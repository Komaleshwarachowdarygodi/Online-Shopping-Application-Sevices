import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CreditCard,
  Dumbbell,
  Headphones,
  Home,
  Laptop,
  LayoutDashboard,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tag,
  Truck,
  Watch,
  Zap,
} from 'lucide-react';
import { api, extractErrorMessage, formatCurrency } from '../api/client';
import type { ApiResponse, Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';

function categoryIcon(name: string) {
  const key = name.toLowerCase();
  if (key.includes('audio')) return Headphones;
  if (key.includes('elec')) return Laptop;
  if (key.includes('access')) return Watch;
  if (key.includes('fit')) return Dumbbell;
  if (key.includes('home')) return Home;
  if (key.includes('fash')) return ShoppingBag;
  return Tag;
}

export const HomePage: React.FC = () => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get<ApiResponse<Product[]>>('/api/products?sortBy=createdAt&sortDir=desc'),
        api.get<ApiResponse<string[]>>('/api/products/categories'),
      ]);
      setAllProducts(prodRes.data.data);
      setCategories(catRes.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to reach Product Service via API Gateway.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const spotlight = allProducts[0] ?? null;
  const miniSpotlights = allProducts.slice(1, 3);
  const featured = allProducts.slice(0, 8);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of allProducts) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [allProducts]);

  const totalStock = useMemo(
    () => allProducts.reduce((sum, p) => sum + (p.quantity || 0), 0),
    [allProducts]
  );

  const firstName = user?.fullName?.split(' ')[0] || 'Shopper';

  return (
    <div className="space-y-16 pb-20">
      {/* Editorial Hero with Live Product Spotlight */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-gradient-to-br from-[#12161E] via-[#0E1116] to-[#131822]">
        <div className="pointer-events-none absolute inset-0 cs-hero-grid" />
        <div className="pointer-events-none absolute -right-28 -top-28 h-[420px] w-[420px] rounded-full bg-gold/10 blur-[110px]" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-[#27384B]/50 blur-[100px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          {/* Left Copy */}
          <div className="space-y-6 lg:col-span-6 animate-fade-up">
            {isAuthenticated ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Welcome back, {firstName}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3.5 py-1.5 text-xs font-semibold text-gold">
                <Sparkles className="h-3.5 w-3.5" />
                Curated Essentials &bull; Live Inventory
              </span>
            )}

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
              {isAuthenticated ? (
                <>
                  Ready for your next <span className="text-gold">upgrade</span>?
                </>
              ) : (
                <>
                  Shop sharper with <span className="text-gold">CartSphere</span>.
                </>
              )}
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-slate-300">
              {isAuthenticated
                ? 'Browse freshly stocked gear, track live order progress, or manage your saved wishlist — all secured end-to-end.'
                : 'Audio gear, precision tech, everyday carry, and studio essentials — backed by atomic inventory reservation, JWT security, and instant checkout.'}
            </p>

            {/* Primary CTA — NEVER shows "Create Free Account" once signed in */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/products" className="cs-btn-primary px-8 py-3.5 text-sm">
                Explore Catalog <ArrowRight className="h-4 w-4" />
              </Link>
              {isAuthenticated ? (
                isAdmin ? (
                  <Link to="/admin" className="cs-btn-secondary px-7 py-3.5 text-sm">
                    <LayoutDashboard className="h-4 w-4 text-gold" /> Admin Console
                  </Link>
                ) : (
                  <Link to="/orders" className="cs-btn-secondary px-7 py-3.5 text-sm">
                    <Package className="h-4 w-4 text-gold" /> My Orders
                  </Link>
                )
              ) : (
                <Link to="/register" className="cs-btn-secondary px-7 py-3.5 text-sm">
                  Create Free Account
                </Link>
              )}
            </div>

            {/* Live Stats Strip */}
            <div className="flex flex-wrap items-center gap-6 border-t border-border-subtle/70 pt-6">
              <div>
                <p className="font-display text-2xl font-extrabold tabular-nums text-white">
                  {allProducts.length || '—'}
                </p>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Live Products</p>
              </div>
              <div className="h-8 w-px bg-border-subtle" />
              <div>
                <p className="font-display text-2xl font-extrabold tabular-nums text-white">
                  {categories.length || '—'}
                </p>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Categories</p>
              </div>
              <div className="h-8 w-px bg-border-subtle" />
              <div>
                <p className="font-display text-2xl font-extrabold tabular-nums text-gold">
                  {totalStock || '—'}
                </p>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Units Ready</p>
              </div>
            </div>
          </div>

          {/* Right: Live Product Spotlight Showcase */}
          <div className="lg:col-span-6">
            {spotlight ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <Link
                  to={`/products/${spotlight.id}`}
                  className="group cs-card-elevated relative overflow-hidden sm:col-span-8"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-elevated sm:h-full sm:min-h-[340px]">
                    {spotlight.imageUrl && (
                      <img
                        src={spotlight.imageUrl}
                        alt={spotlight.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/40 to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full border border-gold/40 bg-obsidian/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gold backdrop-blur-md">
                      Featured Drop
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <p className="text-xs font-medium text-slate-300">{spotlight.category}</p>
                      <h2 className="mt-1 font-display text-xl font-extrabold text-white">
                        {spotlight.name}
                      </h2>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="font-display text-2xl font-extrabold tabular-nums text-gold">
                          {formatCurrency(spotlight.price)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            addItem(spotlight, 1);
                            showToast(`Added ${spotlight.name} to cart`, 'success');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-bold text-gold-ink transition hover:bg-gold-hover"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" /> Add
                        </button>
                      </div>
                    </div>
                  </div>
                </Link>

                <div className="grid grid-cols-2 gap-4 sm:col-span-4 sm:grid-cols-1">
                  {miniSpotlights.map((item) => (
                    <Link
                      key={item.id}
                      to={`/products/${item.id}`}
                      className="group cs-card relative overflow-hidden transition hover:border-gold/50"
                    >
                      <div className="relative h-36 w-full overflow-hidden sm:h-[162px]">
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-3">
                          <p className="line-clamp-1 font-display text-xs font-bold text-white">
                            {item.name}
                          </p>
                          <p className="font-display text-sm font-extrabold tabular-nums text-gold">
                            {formatCurrency(item.price)}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="cs-skeleton h-40 rounded-2xl border border-border-subtle" />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Value / Trust Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="cs-card grid grid-cols-2 divide-y divide-border-subtle/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            { icon: Truck, title: 'Express Shipping', desc: 'Free above $100' },
            { icon: Zap, title: 'Atomic Inventory', desc: 'Zero oversell guarantee' },
            { icon: ShieldCheck, title: 'JWT & BCrypt', desc: 'End-to-end API security' },
            { icon: CreditCard, title: 'Easy Refunds', desc: 'Instant status sync' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-center gap-3.5 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/10 text-gold">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-sm font-bold text-white">{title}</p>
                <p className="text-xs text-slate-400">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Logged-in Quick Actions Strip */}
      {isAuthenticated && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { to: '/products', icon: ShoppingBag, label: 'Continue Shopping', sub: 'Explore live catalog' },
              { to: '/orders', icon: Package, label: 'Track Orders', sub: 'Live delivery status' },
              { to: '/payments', icon: CreditCard, label: 'Payment History', sub: 'Receipts & refunds' },
              { to: '/wishlist', icon: Sparkles, label: 'Saved Wishlist', sub: 'Bookmarked picks' },
            ].map(({ to, icon: Icon, label, sub }) => (
              <Link
                key={to}
                to={to}
                className="cs-card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-gold/50"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-input-bg text-gold">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-white">{label}</p>
                  <p className="truncate text-[11px] text-slate-400">{sub}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Category Cards */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gold">Departments</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-white">Shop by Category</h2>
            </div>
            <Link to="/products" className="text-sm font-semibold text-gold transition hover:text-gold-hover">
              View all &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((cat) => {
              const Icon = categoryIcon(cat);
              const count = categoryCounts[cat] || 0;
              return (
                <Link
                  key={cat}
                  to={`/products?category=${encodeURIComponent(cat)}`}
                  className="group cs-card flex flex-col items-center gap-2.5 p-5 text-center transition hover:-translate-y-1 hover:border-gold/60"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-input-bg text-gold transition group-hover:bg-gold group-hover:text-gold-ink">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-sm font-bold text-white">{cat}</p>
                    <p className="text-[11px] text-slate-400">
                      {count} item{count === 1 ? '' : 's'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Drops */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">Curated Selection</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white">Featured Drops</h2>
          </div>
          <Link to="/products" className="text-sm font-semibold text-gold transition hover:text-gold-hover">
            Shop all products &rarr;
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : error ? (
          <div className="cs-card border-red-500/40 bg-red-500/5 px-6 py-12 text-center">
            <p className="font-display text-lg font-bold text-red-200">{error}</p>
            <button type="button" onClick={() => void load()} className="cs-btn-secondary mt-4">
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
          </div>
        ) : featured.length === 0 ? (
          <div className="cs-card px-6 py-14 text-center">
            <p className="font-display text-lg font-bold text-white">No products loaded yet</p>
            <p className="mt-2 text-sm text-slate-400">
              Start Eureka, API Gateway, and Product Service with seeded MySQL data to view live items.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Guest-Only Closing Banner (hidden once logged in) */}
      {!isAuthenticated && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="cs-card relative overflow-hidden p-8 sm:p-12">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gold/15 blur-3xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-gold">Member Access</p>
                <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  Save carts, track orders, and check out in seconds.
                </h2>
                <p className="text-sm text-slate-400">
                  Create your free CartSphere account — secured with BCrypt hashing and signed JWT sessions.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/register" className="cs-btn-primary px-8 py-3.5 text-sm">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/login" className="cs-btn-secondary px-7 py-3.5 text-sm">
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
