import React, { useEffect, useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import { api, extractErrorMessage, formatCurrency, formatDate } from '../api/client';
import type { ApiResponse, Payment } from '../types';
import { AdminLayout } from '../components/AdminLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PaymentStatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

export const AdminPaymentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refundingId, setRefundingId] = useState<number | null>(null);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiResponse<Payment[]>>('/api/payments');
      setPayments(res.data.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load payments'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPayments();
  }, []);

  const handleRefund = async (payment: Payment) => {
    if (!window.confirm(`Mark payment ${payment.paymentReference} (${formatCurrency(payment.amount)}) as REFUNDED?`)) {
      return;
    }
    setRefundingId(payment.id);
    try {
      await api.post(`/api/payments/${payment.id}/refund`);
      showToast(`Refunded ${payment.paymentReference}`, 'success');
      await loadPayments();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Refund failed'), 'error');
    } finally {
      setRefundingId(null);
    }
  };

  const totalCollected = payments
    .filter((p) => p.status === 'SUCCESS')
    .reduce((sum, p) => sum + p.amount, 0);
  const totalRefunded = payments
    .filter((p) => p.status === 'REFUNDED')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <AdminLayout title="Payment Transactions" subtitle="Audit simulated payments and issue refunds synced to Order Service.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="cs-card p-5">
          <p className="text-xs text-slate-400">Net Collected (SUCCESS)</p>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-emerald-300">
            {formatCurrency(totalCollected)}
          </p>
        </div>
        <div className="cs-card p-5">
          <p className="text-xs text-slate-400">Total Refunded</p>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-sky-300">
            {formatCurrency(totalRefunded)}
          </p>
        </div>
        <div className="cs-card p-5">
          <p className="text-xs text-slate-400">Total Attempts</p>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-white">{payments.length}</p>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading payment ledger..." />
      ) : payments.length === 0 ? (
        <div className="cs-card p-12 text-center text-sm text-slate-400">No payments recorded yet.</div>
      ) : (
        <div className="cs-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-charcoal text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {payments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-surface-elevated/40">
                    <td className="px-5 py-3.5 font-mono text-xs text-white">{pay.paymentReference}</td>
                    <td className="px-5 py-3.5 text-slate-300">#{pay.orderId}</td>
                    <td className="px-5 py-3.5 text-slate-400">#{pay.userId}</td>
                    <td className="px-5 py-3.5 text-slate-300">{pay.paymentMethod.replace('_', ' ')}</td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums text-gold">{formatCurrency(pay.amount)}</td>
                    <td className="px-5 py-3.5"><PaymentStatusBadge status={pay.status} /></td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">{formatDate(pay.createdAt)}</td>
                    <td className="px-5 py-3.5 text-right">
                      {pay.status === 'SUCCESS' ? (
                        <button
                          type="button"
                          disabled={refundingId === pay.id}
                          onClick={() => void handleRefund(pay)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-50"
                        >
                          {refundingId === pay.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3.5 w-3.5" />
                          )}
                          Refund
                        </button>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
