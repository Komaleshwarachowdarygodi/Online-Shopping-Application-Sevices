import React, { useEffect, useState } from 'react';
import { api, extractErrorMessage, formatCurrency, formatDate } from '../api/client';
import type { ApiResponse, Order, OrderStatus } from '../types';
import { AdminLayout } from '../components/AdminLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

const STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export const AdminOrdersPage: React.FC = () => {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);

  const loadOrders = async (filter: OrderStatus | 'ALL' = statusFilter) => {
    setLoading(true);
    try {
      const qs = filter === 'ALL' ? '' : `?status=${filter}`;
      const res = await api.get<ApiResponse<Order[]>>(`/api/orders${qs}`);
      setOrders(res.data.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load orders'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders(statusFilter);
  }, [statusFilter]);

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    try {
      await api.put(`/api/orders/${orderId}/status`, { status });
      showToast(`Order #${orderId} moved to ${status}`, 'success');
      await loadOrders();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Status update failed'), 'error');
    }
  };

  return (
    <AdminLayout title="Order Management" subtitle="Monitor fulfillment and update customer order statuses.">
      <div className="flex flex-wrap gap-2">
        {(['ALL', ...STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === s
                ? 'border-gold bg-gold text-gold-ink'
                : 'border-border-subtle bg-surface text-slate-300 hover:border-slate-500'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
      {loading ? (
        <LoadingSpinner label="Loading orders..." />
      ) : orders.length === 0 ? (
        <div className="cs-card p-12 text-center text-sm text-slate-400">No orders have been placed yet.</div>
      ) : (
        <div className="cs-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-charcoal text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Items</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-elevated/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-white">{order.orderNumber}</p>
                      <p className="text-xs text-slate-400">{formatDate(order.createdAt)}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">
                      <p>User #{order.userId}</p>
                      <p className="text-xs text-slate-500">{order.shippingPhone}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-300">
                      {order.items.map((item) => (
                        <div key={item.id}>{item.quantity}&times; {item.productName}</div>
                      ))}
                    </td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums text-gold">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-5 py-3.5"><PaymentStatusBadge status={order.paymentStatus} /></td>
                    <td className="px-5 py-3.5"><OrderStatusBadge status={order.status} /></td>
                    <td className="px-5 py-3.5">
                      <select
                        value={order.status}
                        disabled={order.status === 'CANCELLED' || order.status === 'DELIVERED'}
                        onChange={(e) => void handleStatusChange(order.id, e.target.value as OrderStatus)}
                        className="cs-input py-1.5 text-xs"
                        aria-label={`Update status for ${order.orderNumber}`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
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
