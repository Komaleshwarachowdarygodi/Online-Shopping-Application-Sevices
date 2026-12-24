import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CreditCard } from 'lucide-react';
import { api, extractErrorMessage, formatCurrency, formatDate } from '../api/client';
import type { ApiResponse, Payment } from '../types';
import { PaymentStatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const PaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<ApiResponse<Payment[]>>('/api/payments/my');
        setPayments(res.data.data);
      } catch (err) {
        setError(extractErrorMessage(err, 'Unable to load payment history'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading payment history..." />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-extrabold text-white">Payment History</h1>
        <p className="mt-1 text-sm text-slate-400">
          Every simulated payment attempt, status, and linked order receipt.
        </p>
      </div>

      {error ? (
        <div className="cs-card border-red-500/40 p-8 text-center text-red-200">{error}</div>
      ) : payments.length === 0 ? (
        <div className="cs-card space-y-4 p-14 text-center">
          <CreditCard className="mx-auto h-12 w-12 text-gold" />
          <h2 className="font-display text-xl font-bold text-white">No payments recorded yet</h2>
          <p className="text-sm text-slate-400">Completed and declined checkout attempts will appear here.</p>
          <Link to="/products" className="cs-btn-primary">
            Explore Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="cs-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-charcoal text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {payments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-surface-elevated/40">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-100">{pay.paymentReference}</td>
                    <td className="px-5 py-3.5">
                      <Link to={`/orders/${pay.orderId}`} className="font-semibold text-gold hover:underline">
                        Order #{pay.orderId}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">{pay.paymentMethod.replace('_', ' ')}</td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums text-white">{formatCurrency(pay.amount)}</td>
                    <td className="px-5 py-3.5">
                      <PaymentStatusBadge status={pay.status} />
                      {pay.failureReason && (
                        <p className="mt-1 text-[11px] text-red-300">{pay.failureReason}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">{formatDate(pay.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
