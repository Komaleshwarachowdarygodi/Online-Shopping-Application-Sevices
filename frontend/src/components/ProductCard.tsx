import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Flame, Heart, Package, ShoppingCart } from 'lucide-react';
import type { Product } from '../types';
import { formatCurrency } from '../api/client';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { items, addItem } = useCart();
  const { isSaved, toggle } = useWishlist();
  const { showToast } = useToast();

  const saved = isSaved(product.id);
  const inCartQty = items.find((i) => i.product.id === product.id)?.quantity ?? 0;
  const lowStock = product.inStock && product.quantity <= 12;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1);
    showToast(`Added ${product.name} to cart`, 'success');
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggle(product);
    showToast(
      added ? `Saved ${product.name} to wishlist` : `Removed ${product.name} from wishlist`,
      'info'
    );
  };

  return (
    <Link
      to={`/products/${product.id}`}
      className="group cs-card flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-[0_24px_60px_-24px_rgba(245,213,30,0.22)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-elevated">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-500">
            <Package className="h-10 w-10" />
          </div>
        )}

        {/* Subtle bottom gradient for polish */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-obsidian/70 via-obsidian/20 to-transparent" />

        {/* Category Badge */}
        <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-obsidian/75 px-2.5 py-1 text-[11px] font-semibold text-slate-100 backdrop-blur-md">
          {product.category}
        </span>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 hover:scale-105 ${
            saved
              ? 'border-rose-400/60 bg-rose-500/20 text-rose-300'
              : 'border-white/10 bg-obsidian/70 text-slate-300 hover:border-rose-400/50 hover:text-rose-300'
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Stock Status Pill */}
        {!product.inStock ? (
          <span className="absolute bottom-3 left-3 rounded-full border border-red-500/40 bg-obsidian/85 px-2.5 py-1 text-[11px] font-semibold text-red-300 backdrop-blur-md">
            Out of Stock
          </span>
        ) : lowStock ? (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-obsidian/85 px-2.5 py-1 text-[11px] font-semibold text-amber-300 backdrop-blur-md">
            <Flame className="h-3 w-3" /> Only {product.quantity} left
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-display text-[15px] font-bold text-white transition-colors group-hover:text-gold">
            {product.name}
          </h3>
        </div>
        <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-400">
          {product.description || 'Quality CartSphere curated essential.'}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-border-subtle/70 pt-3">
          <div>
            <p className="font-display text-lg font-extrabold tabular-nums text-white">
              {formatCurrency(product.price)}
            </p>
            <p className="text-[11px] text-slate-400">
              {product.inStock ? `${product.quantity} in stock` : 'Unavailable'}
            </p>
          </div>
          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleAdd}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all duration-200 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 ${
              inCartQty > 0
                ? 'border border-gold/50 bg-gold/15 text-gold hover:bg-gold hover:text-gold-ink'
                : 'bg-gold text-gold-ink hover:bg-gold-hover hover:shadow-gold'
            }`}
          >
            {inCartQty > 0 ? (
              <>
                <Check className="h-3.5 w-3.5" /> In Cart ({inCartQty})
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5" /> Add
              </>
            )}
          </button>
        </div>
      </div>
    </Link>
  );
};
