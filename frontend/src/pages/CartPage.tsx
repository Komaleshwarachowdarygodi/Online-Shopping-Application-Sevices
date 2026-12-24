import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Package, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../api/client';

export const CartPage: React.FC = () => {
  const { items, subtotal, totalItems, updateQuantity, removeItem, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="cs-card space-y-5 p-12">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-input-bg text-gold">
            <ShoppingBag className="h-8 w-8" />
          </span>
          <h1 className="font-display text-2xl font-bold text-white">Your cart is empty</h1>
          <p className="text-sm text-slate-400">Discover audio, tech, fashion, and studio essentials in our catalog.</p>
          <Link to="/products" className="cs-btn-primary">
            Browse Products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white">Shopping Cart</h1>
          <p className="mt-1 text-sm text-slate-400">
            {totalItems} item{totalItems === 1 ? '' : 's'} ready for checkout
          </p>
        </div>
        <button type="button" onClick={clearCart} className="text-xs font-semibold text-red-300 hover:text-red-200">
          Clear cart
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {items.map(({ product, quantity }) => (
            <div key={product.id} className="cs-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <Link
                to={`/products/${product.id}`}
                className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-surface-elevated sm:w-28"
              >
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-500">
                    <Package className="h-7 w-7" />
                  </div>
                )}
              </Link>

              <div className="flex-1 min-w-0">
                <Link to={`/products/${product.id}`} className="font-display text-base font-bold text-white hover:text-gold">
                  {product.name}
                </Link>
                <p className="mt-0.5 text-xs text-slate-400">{product.category}</p>
                <p className="mt-1.5 text-sm font-semibold tabular-nums text-gold">
                  {formatCurrency(product.price)} <span className="text-xs font-normal text-slate-500">each</span>
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <div className="inline-flex items-center rounded-full border border-border-subtle bg-input-bg p-1">
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, quantity - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-200 hover:bg-surface-elevated"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-bold tabular-nums text-white">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, quantity + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-200 hover:bg-surface-elevated"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-display text-base font-bold tabular-nums text-white">
                    {formatCurrency(product.price * quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(product.id)}
                    className="text-slate-500 transition hover:text-red-300"
                    aria-label={`Remove ${product.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4">
          <div className="cs-card sticky top-24 space-y-5 p-6">
            <h2 className="font-display text-lg font-bold text-white">Order Summary</h2>
            <div className="space-y-3 border-b border-border-subtle pb-4 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal ({totalItems} items)</span>
                <span className="tabular-nums font-medium">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Shipping</span>
                <span className="font-medium text-emerald-300">Free</span>
              </div>
            </div>
            <div className="flex justify-between text-base font-bold text-white">
              <span>Estimated Total</span>
              <span className="font-display text-xl tabular-nums text-gold">{formatCurrency(subtotal)}</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Final unit prices and inventory availability are re-verified server-side by Order &amp; Product services at checkout.
            </p>
            <Link to="/checkout" className="cs-btn-primary w-full py-3.5">
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
};
