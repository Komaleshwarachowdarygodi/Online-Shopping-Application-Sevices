import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import { api, extractErrorMessage, formatCurrency, formatDate } from '../api/client';
import type { ApiResponse, Order } from '../types';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get<ApiResponse<Order[]>>('/api/orders/my');
        setOrders(res.data.data);
      } catch (err) {
        setError(extractErrorMessage(err, 'Unable to load your orders'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading your order history..." />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-extrabold text-white">My Orders</h1>
        <p className="mt-1 text-sm text-slate-400">Track statuses, retry pending payments, or view receipts.</p>
      </div>

      {error ? (
        <div className="cs-card border-red-500/40 p-8 text-center text-red-200">{error}</div>
      ) : orders.length === 0 ? (
        <div className="cs-card space-y-4 p-14 text-center">
          <Package className="mx-auto h-12 w-12 text-gold" />
          <h2 className="font-display text-xl font-bold text-white">No orders yet</h2>
          <p className="text-sm text-slate-400">Once you place an order, it will appear right here.</p>
          <Link to="/products" className="cs-btn-primary">
            Start Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="cs-card block p-5 transition hover:border-gold/50 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-lg font-bold text-white">{order.orderNumber}</span>
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </div>
                  <p className="text-xs text-slate-400">
                    Placed {formatDate(order.createdAt)} &bull; {order.items.length} item{order.items.length === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-display text-xl font-extrabold tabular-nums text-gold">
                    {formatCurrency(order.totalAmount)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
