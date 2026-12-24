import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, DollarSign, Package, ShoppingBag, Users } from 'lucide-react';
import { api, extractErrorMessage, formatCurrency, formatDate } from '../api/client';
import type { ApiResponse, Order, Payment, Product, User } from '../types';
import { AdminLayout } from '../components/AdminLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';

export const AdminDashboardPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [p, o, u, pay] = await Promise.all([
          api.get<ApiResponse<Product[]>>('/api/products'),
          api.get<ApiResponse<Order[]>>('/api/orders'),
          api.get<ApiResponse<User[]>>('/api/users'),
          api.get<ApiResponse<Payment[]>>('/api/payments'),
        ]);
        setProducts(p.data.data);
        setOrders(o.data.data);
        setUsers(u.data.data);
        setPayments(pay.data.data);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load admin overview'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const revenue = payments
    .filter((pay) => pay.status === 'SUCCESS')
    .reduce((sum, pay) => sum + pay.amount, 0);
  const lowStockCount = products.filter((p) => p.quantity <= 5).length;

  return (
    <AdminLayout title="Dashboard Overview" subtitle="Live store metrics aggregated from all 4 microservices.">
      {loading ? (
        <LoadingSpinner label="Aggregating live KPIs..." />
      ) : error ? (
        <div className="cs-card border-red-500/40 p-8 text-center text-red-200">{error}</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Revenue', value: formatCurrency(revenue), icon: DollarSign, accent: 'text-gold' },
              { label: 'Total Orders', value: String(orders.length), icon: Package, accent: 'text-sky-300' },
              { label: 'Active Products', value: String(products.length), icon: ShoppingBag, accent: 'text-emerald-300' },
              { label: 'Registered Users', value: String(users.length), icon: Users, accent: 'text-indigo-300' },
            ].map(({ label, value, icon: Icon, accent }) => (
              <div key={label} className="cs-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-400">{label}</p>
                  <Icon className={`h-5 w-5 ${accent}`} />
                </div>
                <p className="mt-3 font-display text-3xl font-extrabold tabular-nums text-white">{value}</p>
              </div>
            ))}
          </div>

          {lowStockCount > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm text-amber-200">
              <span className="flex items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <strong>{lowStockCount}</strong> product{lowStockCount === 1 ? ' is' : 's are'} running low on stock (5 units or fewer).
              </span>
              <Link to="/admin/products" className="font-bold underline">Manage Inventory</Link>
            </div>
          )}

          <div className="cs-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
              <h2 className="font-display text-base font-bold text-white">Recent Orders</h2>
              <Link to="/admin/orders" className="text-xs font-semibold text-gold hover:text-gold-hover">
                View all &rarr;
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-400">No orders placed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-charcoal text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-6 py-3">Order</th>
                      <th className="px-6 py-3">Customer ID</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Payment</th>
                      <th className="px-6 py-3">Total</th>
                      <th className="px-6 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {orders.slice(0, 6).map((order) => (
                      <tr key={order.id} className="hover:bg-surface-elevated/50">
                        <td className="px-6 py-3.5 font-semibold text-white">{order.orderNumber}</td>
                        <td className="px-6 py-3.5 text-slate-300">#{order.userId}</td>
                        <td className="px-6 py-3.5"><OrderStatusBadge status={order.status} /></td>
                        <td className="px-6 py-3.5"><PaymentStatusBadge status={order.paymentStatus} /></td>
                        <td className="px-6 py-3.5 font-semibold tabular-nums text-gold">{formatCurrency(order.totalAmount)}</td>
                        <td className="px-6 py-3.5 text-xs text-slate-400">{formatDate(order.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
