import React from 'react';
import { NavLink } from 'react-router-dom';
import { CreditCard, LayoutDashboard, Package, ShoppingBag, Tag, Users } from 'lucide-react';

export const AdminLayout: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
      isActive
        ? 'border-gold bg-gold text-gold-ink'
        : 'border-border-subtle bg-surface text-slate-300 hover:border-slate-500 hover:text-white'
    }`;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Admin Console</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
        <nav className="flex flex-wrap gap-2">
          <NavLink to="/admin" end className={linkClass}>
            <LayoutDashboard className="h-3.5 w-3.5" /> Overview
          </NavLink>
          <NavLink to="/admin/products" className={linkClass}>
            <ShoppingBag className="h-3.5 w-3.5" /> Products
          </NavLink>
          <NavLink to="/admin/orders" className={linkClass}>
            <Package className="h-3.5 w-3.5" /> Orders
          </NavLink>
          <NavLink to="/admin/payments" className={linkClass}>
            <CreditCard className="h-3.5 w-3.5" /> Payments
          </NavLink>
          <NavLink to="/admin/coupons" className={linkClass}>
            <Tag className="h-3.5 w-3.5" /> Coupons
          </NavLink>
          <NavLink to="/admin/users" className={linkClass}>
            <Users className="h-3.5 w-3.5" /> Users
          </NavLink>
        </nav>
      </div>
      {children}
    </div>
  );
};
