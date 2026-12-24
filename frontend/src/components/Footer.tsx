import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';

export const Footer: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <footer className="mt-auto border-t border-border-subtle bg-[#0B0D11]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <BrandLogo />
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              Modern online shopping powered by Spring Boot 3, Spring Cloud Gateway, Eureka service discovery, and MySQL 8 — engineered for speed, atomic inventory safety, and clean UX.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Secured with BCrypt &amp; HS256 JWT
            </div>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Shop</h3>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link to="/products" className="transition hover:text-gold">All Products</Link></li>
              <li><Link to="/wishlist" className="transition hover:text-gold">Wishlist</Link></li>
              <li><Link to="/cart" className="transition hover:text-gold">Shopping Cart</Link></li>
              <li><Link to="/checkout" className="transition hover:text-gold">Checkout</Link></li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Account</h3>
            <ul className="space-y-2 text-xs text-slate-400">
              {isAuthenticated ? (
                <>
                  <li><Link to="/orders" className="transition hover:text-gold">My Orders</Link></li>
                  <li><Link to="/payments" className="transition hover:text-gold">Payment History</Link></li>
                  <li><Link to="/profile" className="transition hover:text-gold">Profile &amp; Security</Link></li>
                  {isAdmin && (
                    <li><Link to="/admin" className="font-semibold text-gold transition hover:text-gold-hover">Admin Console</Link></li>
                  )}
                </>
              ) : (
                <>
                  <li><Link to="/login" className="transition hover:text-gold">Sign In</Link></li>
                  <li><Link to="/register" className="transition hover:text-gold">Create Account</Link></li>
                </>
              )}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Platform</h3>
            <p className="text-xs leading-relaxed text-slate-400">
              6 Spring Boot microservices behind a single API Gateway with simulated checkout payments — zero real card data is collected or stored.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border-subtle/70 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} CartSphere. All rights reserved.</p>
          <p>Simulated checkout demo &bull; Built with React, TypeScript &amp; Spring Cloud</p>
        </div>
      </div>
    </footer>
  );
};
