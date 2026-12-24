import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingCart,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { BrandLogo } from './BrandLogo';
import { CartDrawer } from './CartDrawer';

export const Navbar: React.FC = () => {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { totalItems } = useCart();
  const { count: wishlistCount } = useWishlist();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [query, setQuery] = useState('');

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setMobileOpen(false);
    navigate(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : '/products');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative whitespace-nowrap px-1 py-2 text-sm font-medium transition-colors ${
      isActive ? 'text-gold' : 'text-slate-300 hover:text-white'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border-subtle/80 bg-[#0E1116]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0 focus:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-6 lg:flex">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              Products
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to="/orders" className={navLinkClass}>
                  Orders
                </NavLink>
                <NavLink to="/payments" className={navLinkClass}>
                  Payments
                </NavLink>
              </>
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

          {/* Compact Search Bar */}
          <form onSubmit={handleSearch} className="relative hidden flex-1 max-w-xs md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-full border border-border-subtle bg-surface/90 py-2 pl-9 pr-4 text-xs text-white placeholder-slate-400 transition focus:border-gold/60 focus:bg-input-bg focus:outline-none"
            />
          </form>

          <div className="hidden items-center gap-2.5 md:flex">
            <Link
              to="/wishlist"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-surface text-slate-200 transition hover:border-rose-400/50 hover:text-rose-300"
              aria-label="Wishlist"
              title="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-surface text-slate-200 transition hover:border-gold/50 hover:text-gold"
              aria-label="Open shopping cart"
              title="Cart"
            >
              <ShoppingCart className="h-4 w-4" />
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-gold-ink">
                  {totalItems}
                </span>
              )}
            </button>

            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-gold/50"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold/20 text-[11px] font-extrabold text-gold">
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[110px] truncate">{user.fullName.split(' ')[0]}</span>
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
              <div className="flex items-center gap-2">
                <Link to="/login" className="cs-btn-secondary py-2 px-4 text-xs">
                  Sign In
                </Link>
                <Link to="/register" className="cs-btn-primary py-2 px-4 text-xs">
                  Create Account
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Link
              to="/wishlist"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-slate-200"
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-slate-200"
              aria-label="Open shopping cart"
            >
              <ShoppingCart className="h-4 w-4" />
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-gold-ink">
                  {totalItems}
                </span>
              )}
            </button>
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
            <form onSubmit={handleSearch} className="relative mb-3">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products..."
                className="cs-input py-2.5 pl-10 text-xs"
              />
            </form>
            <div className="flex flex-col gap-1.5">
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-surface">
                Home
              </NavLink>
              <NavLink to="/products" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-surface">
                Products
              </NavLink>
              <NavLink to="/wishlist" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-surface">
                <Heart className="h-4 w-4 text-rose-300" /> Wishlist {wishlistCount > 0 ? `(${wishlistCount})` : ''}
              </NavLink>
              {isAuthenticated && (
                <>
                  <NavLink to="/orders" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-surface">
                    <Package className="h-4 w-4 text-gold" /> My Orders
                  </NavLink>
                  <NavLink to="/payments" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-surface">
                    <CreditCard className="h-4 w-4 text-gold" /> Payments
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

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
};
