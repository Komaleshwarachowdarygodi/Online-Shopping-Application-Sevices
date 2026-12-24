import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Zap,
} from 'lucide-react';
import { api, extractErrorMessage, formatCurrency } from '../api/client';
import type { ApiResponse, Product } from '../types';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ProductCard } from '../components/ProductCard';
import { ProductReviews } from '../components/ProductReviews';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { isSaved, toggle } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<ApiResponse<Product>>(`/api/products/${id}`);
        const item = res.data.data;
        setProduct(item);
        setQuantity(1);

        const relRes = await api.get<ApiResponse<Product[]>>(
          `/api/products?category=${encodeURIComponent(item.category)}`
        );
        setRelated(relRes.data.data.filter((p) => p.id !== item.id).slice(0, 4));
      } catch (err) {
        setError(extractErrorMessage(err, 'Product not found'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading product details..." />;
  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="cs-card p-10">
          <p className="font-display text-xl font-bold text-white">{error || 'Product unavailable'}</p>
          <Link to="/products" className="cs-btn-secondary mt-6">
            <ArrowLeft className="h-4 w-4" /> Back to catalog
          </Link>
        </div>
      </div>
    );
  }

  const saved = isSaved(product.id);

  const handleAddToCart = () => {
    addItem(product, quantity);
    showToast(`Added ${quantity} x ${product.name} to cart`, 'success');
  };

  const handleBuyNow = () => {
    addItem(product, quantity);
    navigate('/checkout');
  };

  const handleWishlist = () => {
    const added = toggle(product);
    showToast(added ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <nav className="mb-6 flex items-center gap-2 text-xs text-slate-400">
          <Link to="/" className="hover:text-gold">Home</Link>
          <span>/</span>
          <Link to="/products" className="hover:text-gold">Products</Link>
          <span>/</span>
          <Link to={`/products?category=${encodeURIComponent(product.category)}`} className="hover:text-gold">
            {product.category}
          </Link>
          <span>/</span>
          <span className="truncate text-slate-200">{product.name}</span>
        </nav>

        <div className="cs-card overflow-hidden">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="relative aspect-[4/3] w-full bg-surface-elevated lg:aspect-auto lg:min-h-[460px]">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[320px] items-center justify-center text-slate-500">
                  <Package className="h-14 w-14" />
                </div>
              )}
              <button
                type="button"
                onClick={handleWishlist}
                aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition ${
                  saved
                    ? 'border-rose-400/60 bg-rose-500/20 text-rose-300'
                    : 'border-white/15 bg-obsidian/70 text-slate-200 hover:border-rose-400/50 hover:text-rose-300'
                }`}
              >
                <Heart className={`h-5 w-5 ${saved ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-10">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="cs-badge border-gold/40 bg-gold/10 text-gold">{product.category}</span>
                  {product.inStock ? (
                    <span className="cs-badge border-emerald-500/40 bg-emerald-500/10 text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {product.quantity} available
                    </span>
                  ) : (
                    <span className="cs-badge border-red-500/40 bg-red-500/10 text-red-300">Out of stock</span>
                  )}
                </div>

                <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
                  {product.name}
                </h1>

                <p className="font-display text-4xl font-extrabold tabular-nums text-gold">
                  {formatCurrency(product.price)}
                </p>

                <p className="text-sm leading-relaxed text-slate-300">
                  {product.description || 'Crafted for everyday performance and backed by CartSphere quality assurance.'}
                </p>

                <div className="grid grid-cols-3 gap-2.5 pt-2">
                  {[
                    { icon: Truck, label: 'Fast Dispatch' },
                    { icon: ShieldCheck, label: 'Stock Reserved' },
                    { icon: RotateCcw, label: 'Easy Cancel' },
                  ].map(({ icon: Icon, label }) => (
                    <div
                      key={label}
                      className="flex flex-col items-center gap-1.5 rounded-xl border border-border-subtle/80 bg-charcoal/70 px-2 py-3 text-center"
                    >
                      <Icon className="h-4 w-4 text-gold" />
                      <span className="text-[11px] font-medium text-slate-300">{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 space-y-5 border-t border-border-subtle pt-6">
                {product.inStock && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Quantity</span>
                    <div className="inline-flex items-center rounded-full border border-border-subtle bg-input-bg p-1">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-slate-200 hover:bg-surface-elevated"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-10 text-center text-sm font-bold tabular-nums text-white">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(product.quantity, q + 1))}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-slate-200 hover:bg-surface-elevated"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={handleAddToCart}
                    className="cs-btn-secondary flex-1 py-3.5"
                  >
                    <ShoppingCart className="h-4 w-4" /> Add to Cart
                  </button>
                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={handleBuyNow}
                    className="cs-btn-primary flex-1 py-3.5"
                  >
                    <Zap className="h-4 w-4" /> Buy Now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews & Ratings */}
      <ProductReviews productId={product.id} />

      {/* Related Products */}
      {related.length > 0 && (
        <section>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gold">More in {product.category}</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-white">You might also like</h2>
            </div>
            <Link
              to={`/products?category=${encodeURIComponent(product.category)}`}
              className="text-sm font-semibold text-gold hover:text-gold-hover"
            >
              See all &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
