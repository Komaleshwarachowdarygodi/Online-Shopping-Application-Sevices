import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers, ShieldCheck, Sparkles, Truck, Zap } from 'lucide-react';
import { api } from '../api/client';
import type { ApiResponse, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const HomePage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          api.get<ApiResponse<Product[]>>('/api/products?sortBy=createdAt&sortDir=desc'),
          api.get<ApiResponse<string[]>>('/api/products/categories'),
        ]);
        setProducts(prodRes.data.data.slice(0, 8));
        setCategories(catRes.data.data);
      } catch {
        // Rendered gracefully as empty state when gateway is offline
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-gradient-to-br from-charcoal via-obsidian to-charcoal">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-input-focus/40 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3.5 py-1 text-xs font-semibold text-gold">
              <Sparkles className="h-3.5 w-3.5" />
              Curated Essentials &bull; Real-Time Microservices
            </span>
            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Shop sharper with <span className="text-gold">CartSphere</span>.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Audio gear, precision tech, everyday carry, and studio essentials — backed by atomic inventory reservation, JWT security, and seamless checkout.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/products" className="cs-btn-primary px-8 py-3.5 text-sm">
                Explore Catalog <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="cs-btn-secondary px-7 py-3.5 text-sm">
                Create Free Account
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-5">
            {[
              { icon: ShieldCheck, title: 'JWT & RBAC', desc: 'Secured gateway & isolated roles' },
              { icon: Zap, title: 'Atomic Stock', desc: 'Zero overselling with SQL guards' },
              { icon: Layers, title: '4 Microservices', desc: 'Dedicated MySQL 8 databases' },
              { icon: Truck, title: 'Instant Tracking', desc: 'Live order lifecycle updates' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="cs-card p-5 transition hover:border-gold/40">
                <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15 text-gold">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="font-display text-sm font-bold text-white">{title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Browse by Category</h2>
              <p className="mt-1 text-sm text-slate-400">Jump straight into what you need</p>
            </div>
            <Link to="/products" className="text-sm font-semibold text-gold hover:text-gold-hover">
              View all &rarr;
            </Link>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {categories.map((cat) => (
              <Link
                key={cat}
                to={`/products?category=${encodeURIComponent(cat)}`}
                className="rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-gold/60 hover:bg-input-bg hover:text-gold"
              >
                {cat}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Featured Drops</h2>
            <p className="mt-1 text-sm text-slate-400">Live catalog pulled straight from Product Service</p>
          </div>
          <Link to="/products" className="text-sm font-semibold text-gold hover:text-gold-hover">
            Shop all products &rarr;
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading live catalog..." />
        ) : products.length === 0 ? (
          <div className="cs-card px-6 py-14 text-center">
            <p className="font-display text-lg font-bold text-white">No products loaded yet</p>
            <p className="mt-2 text-sm text-slate-400">
              Start Eureka, API Gateway, and Product Service with seeded MySQL data to view live items.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
