import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => (
  <footer className="mt-auto border-t border-border-subtle bg-charcoal">
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <div className="space-y-2">
        <BrandLogo />
        <p className="max-w-sm text-xs leading-relaxed text-slate-400">
          Curated commerce powered by Spring Boot 3, Spring Cloud Gateway, Eureka discovery, and isolated MySQL 8 microservices.
        </p>
      </div>
      <div className="flex flex-wrap gap-6 text-xs font-medium text-slate-400">
        <Link to="/products" className="transition hover:text-gold">Catalog</Link>
        <Link to="/cart" className="transition hover:text-gold">Cart</Link>
        <Link to="/orders" className="transition hover:text-gold">Orders</Link>
        <Link to="/profile" className="transition hover:text-gold">Account</Link>
      </div>
      <p className="text-xs text-slate-500">
        &copy; {new Date().getFullYear()} CartSphere. Simulated checkout demo.
      </p>
    </div>
  </footer>
);
