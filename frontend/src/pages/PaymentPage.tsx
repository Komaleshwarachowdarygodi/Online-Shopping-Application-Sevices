import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Banknote, CheckCircle2, CreditCard, Landmark, Loader2, ShieldAlert, Smartphone, XCircle } from 'lucide-react';
import { api, extractErrorMessage, formatCurrency } from '../api/client';
import type { ApiResponse, Order, Payment, PaymentMethod, PaymentStatus } from '../types';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';

const METHODS: { id: PaymentMethod; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'CARD', label: 'Debit / Credit Card', desc: 'Simulated card authorization', icon: CreditCard },
  { id: 'UPI', label: 'UPI Instant', desc: 'Simulated UPI transfer', icon: Smartphone },
  { id: 'NET_BANKING', label: 'Net Banking', desc: 'Simulated bank gateway', icon: Landmark },
  { id: 'COD', label: 'Cash on Delivery', desc: 'Pay when order arrives', icon: Banknote },
];

export const PaymentPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [simulateOutcome, setSimulateOutcome] = useState<PaymentStatus>('SUCCESS');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get<ApiResponse<Order>>(`/api/orders/${orderId}`);
        setOrder(res.data.data);
      } catch (err) {
        setError(extractErrorMessage(err, 'Unable to load order details'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [orderId]);

  if (loading) return <LoadingSpinner label="Preparing checkout payment..." />;
  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="cs-card space-y-4 p-10">
          <p className="font-display text-xl font-bold text-white">{error || 'Order not found'}</p>
          <Link to="/orders" className="cs-btn-secondary">Back to My Orders</Link>
        </div>
      </div>
    );
  }

  const handlePay = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post<ApiResponse<Payment>>('/api/payments', {
        orderId: order.id,
        paymentMethod: method,
        simulateOutcome: method === 'COD' ? 'SUCCESS' : simulateOutcome,
      });
      const payment = res.data.data;
      showToast(res.data.message, payment.status === 'SUCCESS' ? 'success' : 'error');
      navigate(`/orders/${order.id}/confirmation`, { state: { payment }, replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Payment processing failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const alreadyPaid = order.paymentStatus === 'SUCCESS';
  const cancelled = order.status === 'CANCELLED';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="cs-card p-6 sm:p-9 space-y-6">
        <div className="flex flex-col gap-2 border-b border-border-subtle pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gold">Simulated Payment Gateway</p>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-white">Order {order.orderNumber}</h1>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-400">Amount Due</p>
            <p className="font-display text-3xl font-extrabold tabular-nums text-gold">
              {formatCurrency(order.totalAmount)}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Demo Mode Only:</strong> Never enter real card numbers, CVVs, or bank passwords. CartSphere simulates payment authorization securely on the server without collecting sensitive financial data.
          </span>
        </div>

        {alreadyPaid && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            This order has already been paid. <Link to={`/orders/${order.id}`} className="font-bold underline">View order details</Link>.
          </div>
        )}

        {cancelled && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            This order was cancelled and cannot be paid.
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-200">
            {error}
          </div>
        )}

        {!alreadyPaid && !cancelled && (
          <>
            <div className="space-y-3">
              <p className="cs-label">Choose Payment Method</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {METHODS.map(({ id, label, desc, icon: Icon }) => {
                  const selected = method === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMethod(id)}
                      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-gold bg-gold/10 text-white'
                          : 'border-border-subtle bg-input-bg/60 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${selected ? 'text-gold' : 'text-slate-400'}`} />
                      <div>
                        <p className="text-sm font-bold">{label}</p>
                        <p className="text-xs text-slate-400">{desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {method !== 'COD' && (
              <div className="space-y-2.5 rounded-2xl border border-border-subtle bg-charcoal/80 p-4">
                <p className="text-xs font-semibold text-slate-300">Demo Outcome Simulator</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSimulateOutcome('SUCCESS')}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                      simulateOutcome === 'SUCCESS'
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
                        : 'border-border-subtle bg-surface text-slate-400 hover:text-white'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" /> Simulate Success
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulateOutcome('FAILED')}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                      simulateOutcome === 'FAILED'
                        ? 'border-red-500/60 bg-red-500/15 text-red-200'
                        : 'border-border-subtle bg-surface text-slate-400 hover:text-white'
                    }`}
                  >
                    <XCircle className="h-4 w-4" /> Simulate Decline
                  </button>
                </div>
              </div>
            )}

            <button type="button" onClick={handlePay} disabled={submitting} className="cs-btn-primary w-full py-3.5 text-sm">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Processing simulated payment...
                </>
              ) : method === 'COD' ? (
                `Confirm Cash on Delivery (${formatCurrency(order.totalAmount)})`
              ) : (
                `Pay ${formatCurrency(order.totalAmount)} (Simulated)`
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
