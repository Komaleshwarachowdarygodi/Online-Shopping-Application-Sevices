import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, Package, ShoppingCart, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { BrandLogo } from './BrandLogo';

export const Navbar: React.FC = () => {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative px-1 py-2 text-sm font-medium transition-colors ${
      isActive ? 'text-gold' : 'text-slate-300 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle/80 bg-charcoal/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="focus:outline-none">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/products" className={navLinkClass}>
            Products
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/orders" className={navLinkClass}>
              My Orders
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <LayoutDashboard className="h-4 w-4" />
                Admin
              </span>
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-surface text-slate-200 transition hover:border-gold/50 hover:text-gold"
            aria-label="Shopping cart"
          >
            <ShoppingCart className="h-4 w-4" />
            {totalItems > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-gold-ink">
                {totalItems}
              </span>
            )}
          </Link>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-gold/50"
              >
                <UserIcon className="h-3.5 w-3.5 text-gold" />
                <span className="max-w-[120px] truncate">{user.fullName}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-surface text-slate-400 transition hover:border-red-500/40 hover:text-red-300"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link to="/login" className="cs-btn-secondary py-2 px-5 text-xs">
                Sign In
              </Link>
              <Link to="/register" className="cs-btn-primary py-2 px-5 text-xs">
                Create Account
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/cart"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-slate-200"
            aria-label="Shopping cart"
          >
            <ShoppingCart className="h-4 w-4" />
            {totalItems > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-gold-ink">
                {totalItems}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-slate-200"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border-subtle bg-charcoal px-4 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-2">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-surface">
              Home
            </NavLink>
            <NavLink to="/products" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-surface">
              Products
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to="/orders" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-surface">
                  <Package className="h-4 w-4 text-gold" /> My Orders
                </NavLink>
                <NavLink to="/profile" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-surface">
                  <UserIcon className="h-4 w-4 text-gold" /> Profile
                </NavLink>
              </>
            )}
            {isAdmin && (
              <NavLink to="/admin" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-gold hover:bg-surface">
                <LayoutDashboard className="h-4 w-4" /> Admin Console
              </NavLink>
            )}
            <div className="mt-2 flex flex-col gap-2 border-t border-border-subtle pt-3">
              {isAuthenticated ? (
                <button type="button" onClick={handleLogout} className="cs-btn-danger w-full justify-center">
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="cs-btn-secondary w-full justify-center">
                    Sign In
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="cs-btn-primary w-full justify-center">
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
