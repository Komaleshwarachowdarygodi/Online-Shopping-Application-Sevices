import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, FileDown, Loader2, MapPin, Phone, XCircle } from 'lucide-react';
import { api, extractErrorMessage, formatCurrency, formatDate } from '../api/client';
import type { ApiResponse, Order, Payment } from '../types';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { openPrintableInvoice } from '../utils/invoice';

const TIMELINE = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] as const;

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = async () => {
    setLoading(true);
    setError(null);
    try {
      const [orderRes, payRes] = await Promise.all([
        api.get<ApiResponse<Order>>(`/api/orders/${id}`),
        api.get<ApiResponse<Payment[]>>(`/api/payments/order/${id}`).catch(() => ({ data: { data: [] as Payment[] } })),
      ]);
      setOrder(orderRes.data.data);
      setPayments(payRes.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Order not found'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrder();
  }, [id]);

  const handleCancel = async () => {
    if (!order || !window.confirm('Cancel this order and release reserved stock?')) return;
    setCancelling(true);
    try {
      const res = await api.post<ApiResponse<Order>>(`/api/orders/${order.id}/cancel`);
      setOrder(res.data.data);
      showToast('Order cancelled and inventory restored.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not cancel order'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading order details..." />;
  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="cs-card space-y-4 p-10">
          <p className="font-display text-xl font-bold text-white">{error || 'Order not found'}</p>
          <Link to="/orders" className="cs-btn-secondary">Back to My Orders</Link>
        </div>
      </div>
    );
  }

  const currentIdx = TIMELINE.indexOf(order.status as (typeof TIMELINE)[number]);
  const canPay = order.status !== 'CANCELLED' && order.paymentStatus !== 'SUCCESS';
  const canCancel = order.status === 'PENDING' || order.status === 'CONFIRMED';

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/orders" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-gold">
        <ArrowLeft className="h-4 w-4" /> Back to My Orders
      </Link>

      <div className="cs-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-extrabold text-white">{order.orderNumber}</h1>
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
            <p className="mt-1 text-xs text-slate-400">Placed on {formatDate(order.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                const ok = openPrintableInvoice(order, payments, user?.fullName, user?.email);
                if (!ok) showToast('Allow pop-ups to open the printable PDF invoice.', 'error');
              }}
              className="cs-btn-secondary py-2.5 px-4 text-xs"
            >
              <FileDown className="h-4 w-4 text-gold" /> Invoice (PDF)
            </button>
            {canPay && (
              <Link to={`/payment/${order.id}`} className="cs-btn-primary py-2.5 text-xs">
                <CreditCard className="h-4 w-4" /> Pay Now
              </Link>
            )}
            {canCancel && (
              <button type="button" onClick={handleCancel} disabled={cancelling} className="cs-btn-danger text-xs">
                {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                Cancel Order
              </button>
            )}
          </div>
        </div>

        {/* Status Timeline */}
        {order.status !== 'CANCELLED' && (
          <div className="grid grid-cols-5 gap-2 pt-1">
            {TIMELINE.map((step, index) => {
              const active = index <= currentIdx;
              return (
                <div key={step} className="space-y-2 text-center">
                  <div className={`h-1.5 rounded-full transition ${active ? 'bg-gold' : 'bg-border-subtle'}`} />
                  <p className={`text-[10px] font-semibold tracking-wide sm:text-xs ${active ? 'text-gold' : 'text-slate-500'}`}>
                    {step}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Items */}
        <div className="space-y-3">
          <h2 className="font-display text-base font-bold text-white">Order Items</h2>
          <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-charcoal/60">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 px-4 py-3.5 text-sm">
                <div>
                  <p className="font-semibold text-white">{item.productName}</p>
                  <p className="text-xs text-slate-400">
                    {item.quantity} &times; {formatCurrency(item.unitPrice)}
                  </p>
                </div>
                <span className="font-display font-bold tabular-nums text-white">{formatCurrency(item.lineTotal)}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-col items-end gap-1 pt-2 text-sm">
            {order.discountAmount > 0 && (
              <p className="text-emerald-300">
                Promo ({order.couponCode}):{' '}
                <span className="font-bold tabular-nums">-{formatCurrency(order.discountAmount)}</span>
              </p>
            )}
            <div className="text-lg font-bold text-white">
              <span>Total: </span>
              <span className="ml-2 font-display text-gold tabular-nums">{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Shipping + Payments */}
        <div className="grid grid-cols-1 gap-5 border-t border-border-subtle pt-5 md:grid-cols-2">
          <div className="rounded-2xl border border-border-subtle bg-charcoal/60 p-4 space-y-2 text-sm">
            <h3 className="font-display text-sm font-bold text-white">Shipping Address</h3>
            <p className="flex items-start gap-2 text-slate-300">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {order.shippingAddress}
            </p>
            <p className="flex items-center gap-2 text-slate-300">
              <Phone className="h-4 w-4 shrink-0 text-gold" /> {order.shippingPhone}
            </p>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-charcoal/60 p-4 space-y-2 text-sm">
            <h3 className="font-display text-sm font-bold text-white">Payment Attempts</h3>
            {payments.length === 0 ? (
              <p className="text-xs text-slate-400">No payment attempts recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {payments.map((pay) => (
                  <div key={pay.id} className="flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-mono text-slate-200">{pay.paymentReference}</p>
                      <p className="text-slate-400">{pay.paymentMethod.replace('_', ' ')}</p>
                    </div>
                    <PaymentStatusBadge status={pay.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
