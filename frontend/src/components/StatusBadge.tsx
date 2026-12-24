import React from 'react';
import type { OrderStatus, PaymentStatus } from '../types';

export const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const map: Record<OrderStatus, string> = {
    PENDING: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    CONFIRMED: 'border-gold/40 bg-gold/10 text-gold',
    PROCESSING: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    SHIPPED: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300',
    DELIVERED: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    CANCELLED: 'border-red-500/40 bg-red-500/10 text-red-300',
  };
  return <span className={`cs-badge ${map[status]}`}>{status}</span>;
};

export const PaymentStatusBadge: React.FC<{ status: PaymentStatus }> = ({ status }) => {
  const map: Record<PaymentStatus, string> = {
    PENDING: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    SUCCESS: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    FAILED: 'border-red-500/40 bg-red-500/10 text-red-300',
    REFUNDED: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  };
  return <span className={`cs-badge ${map[status]}`}>{status}</span>;
};
