import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Minus, Package, Plus, ShoppingCart, Zap } from 'lucide-react';
import { api, extractErrorMessage, formatCurrency } from '../api/client';
import type { ApiResponse, Product } from '../types';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<ApiResponse<Product>>(`/api/products/${id}`);
        setProduct(res.data.data);
        setQuantity(1);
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

  const handleAddToCart = () => {
    addItem(product, quantity);
    showToast(`Added ${quantity} x ${product.name} to cart`, 'success');
  };

  const handleBuyNow = () => {
    addItem(product, quantity);
    navigate('/checkout');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/products"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-gold"
      >
        <ArrowLeft className="h-4 w-4" /> Back to catalog
      </Link>

      <div className="cs-card overflow-hidden">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="relative aspect-[4/3] w-full bg-surface-elevated lg:aspect-auto lg:min-h-[420px]">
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

              <h1 className="font-display text-3xl font-extrabold text-white">{product.name}</h1>

              <p className="font-display text-4xl font-extrabold tabular-nums text-gold">
                {formatCurrency(product.price)}
              </p>

              <p className="text-sm leading-relaxed text-slate-300">
                {product.description || 'Crafted for everyday performance and backed by CartSphere quality assurance.'}
              </p>
            </div>

            <div className="mt-8 space-y-5 border-t border-border-subtle pt-6">
              {product.inStock && (
                <div className="flex items-center gap-4">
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
  );
};
