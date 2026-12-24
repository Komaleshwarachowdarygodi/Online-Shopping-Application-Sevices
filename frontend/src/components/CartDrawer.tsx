import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Package, Plus, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../api/client';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

const FREE_SHIPPING_THRESHOLD = 100;

export const CartDrawer: React.FC<CartDrawerProps> = ({ open, onClose }) => {
  const { items, subtotal, totalItems, updateQuantity, removeItem } = useCart();

  if (!open) return null;

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart drawer">
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border-subtle bg-charcoal shadow-2xl animate-slide-in-right">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold/15 text-gold">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-white">Your Cart</h2>
              <p className="text-[11px] text-slate-400">
                {totalItems} item{totalItems === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-slate-300 transition hover:border-slate-500 hover:text-white"
            aria-label="Close cart drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Shipping Meter */}
        {items.length > 0 && (
          <div className="border-b border-border-subtle/80 bg-obsidian/50 px-6 py-3">
            <div className="flex items-center justify-between text-[11px] font-medium">
              {remaining === 0 ? (
                <span className="text-emerald-300">Express free shipping unlocked</span>
              ) : (
                <span className="text-slate-300">
                  Add <strong className="text-gold">{formatCurrency(remaining)}</strong> more for express shipping
                </span>
              )}
              <span className="tabular-nums text-slate-500">{Math.round(progress)}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div
                className="h-full rounded-full bg-gradient-to-r from-gold to-emerald-400 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border-subtle bg-surface text-gold">
                <ShoppingBag className="h-7 w-7" />
              </span>
              <div>
                <p className="font-display text-lg font-bold text-white">Your cart is empty</p>
                <p className="mt-1 text-xs text-slate-400">
                  Explore our curated drops and add essentials to get started.
                </p>
              </div>
              <Link to="/products" onClick={onClose} className="cs-btn-primary px-7 py-2.5 text-xs">
                Browse Catalog <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex gap-3 rounded-2xl border border-border-subtle bg-surface/90 p-3 transition hover:border-slate-600"
                >
                  <Link
                    to={`/products/${product.id}`}
                    onClick={onClose}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface-elevated"
                  >
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-slate-500">
                        <Package className="h-6 w-6" />
                      </div>
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${product.id}`}
                        onClick={onClose}
                        className="line-clamp-1 text-sm font-bold text-white hover:text-gold"
                      >
                        {product.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        className="text-slate-500 transition hover:text-red-300"
                        aria-label={`Remove ${product.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400">{product.category}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-border-subtle bg-input-bg p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-200 hover:bg-surface-elevated"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold tabular-nums text-white">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-200 hover:bg-surface-elevated"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="font-display text-sm font-bold tabular-nums text-gold">
                        {formatCurrency(product.price * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="space-y-3 border-t border-border-subtle bg-obsidian/70 px-6 py-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Subtotal</span>
              <span className="font-display text-xl font-extrabold tabular-nums text-white">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Inventory &amp; pricing verified server-side at checkout.
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link to="/cart" onClick={onClose} className="cs-btn-secondary py-2.5 text-xs">
                Full Cart
              </Link>
              <Link to="/checkout" onClick={onClose} className="cs-btn-primary py-2.5 text-xs">
                Checkout <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
