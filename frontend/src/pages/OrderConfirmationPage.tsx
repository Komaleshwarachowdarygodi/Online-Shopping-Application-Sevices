import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Package, RefreshCw, XCircle } from 'lucide-react';
import { api, formatCurrency, formatDate } from '../api/client';
import type { ApiResponse, Order, Payment } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const OrderConfirmationPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const initialPayment = (location.state as { payment?: Payment } | null)?.payment || null;

  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<Payment | null>(initialPayment);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const orderRes = await api.get<ApiResponse<Order>>(`/api/orders/${id}`);
        setOrder(orderRes.data.data);
        if (!initialPayment) {
          const payRes = await api.get<ApiResponse<Payment[]>>(`/api/payments/order/${id}`);
          setPayment(payRes.data.data[0] || null);
        }
      } catch {
        // leave null
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id, initialPayment]);

  if (loading) return <LoadingSpinner label="Loading order confirmation..." />;
  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="cs-card space-y-4 p-10">
          <h1 className="font-display text-xl font-bold text-white">Order confirmation unavailable</h1>
          <Link to="/orders" className="cs-btn-secondary">Go to My Orders</Link>
        </div>
      </div>
    );
  }

  const succeeded = payment?.status === 'SUCCESS' || order.paymentStatus === 'SUCCESS';

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <div className="cs-card space-y-6 p-8 text-center sm:p-10">
        {succeeded ? (
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300 ring-8 ring-emerald-500/5">
            <CheckCircle2 className="h-9 w-9" />
          </span>
        ) : (
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15 text-red-300 ring-8 ring-red-500/5">
            <XCircle className="h-9 w-9" />
          </span>
        )}

        <div>
          <h1 className="font-display text-3xl font-extrabold text-white">
            {succeeded ? 'Order Confirmed!' : 'Payment Declined'}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {succeeded
              ? 'Your simulated payment succeeded and your order is now confirmed.'
              : payment?.failureReason || 'Your simulated payment was declined. Inventory remains reserved so you can retry.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-border-subtle bg-charcoal/80 p-5 text-left text-sm">
          <div>
            <p className="text-xs text-slate-400">Order Number</p>
            <p className="mt-0.5 font-display font-bold text-white">{order.orderNumber}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total Amount</p>
            <p className="mt-0.5 font-display font-bold tabular-nums text-gold">{formatCurrency(order.totalAmount)}</p>
          </div>
          {payment && (
            <>
              <div>
                <p className="text-xs text-slate-400">Payment Ref</p>
                <p className="mt-0.5 font-mono text-xs text-slate-200">{payment.paymentReference}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Method</p>
                <p className="mt-0.5 text-slate-200">{payment.paymentMethod.replace('_', ' ')}</p>
              </div>
            </>
          )}
          <div className="col-span-2">
            <p className="text-xs text-slate-400">Placed On</p>
            <p className="mt-0.5 text-slate-200">{formatDate(order.createdAt)}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          {!succeeded && order.status !== 'CANCELLED' && (
            <Link to={`/payment/${order.id}`} className="cs-btn-primary">
              <RefreshCw className="h-4 w-4" /> Retry Payment
            </Link>
          )}
          <Link to={`/orders/${order.id}`} className={succeeded ? 'cs-btn-primary' : 'cs-btn-secondary'}>
            <Package className="h-4 w-4" /> View Order Details
          </Link>
          <Link to="/products" className="cs-btn-secondary">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};
