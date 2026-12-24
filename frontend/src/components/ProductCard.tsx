import React from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingCart } from 'lucide-react';
import type { Product } from '../types';
import { formatCurrency } from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { addItem } = useCart();
  const { showToast } = useToast();

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1);
    showToast(`Added ${product.name} to cart`, 'success');
  };

  return (
    <Link
      to={`/products/${product.id}`}
      className="group cs-card flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-gold/50"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-elevated">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-500">
            <Package className="h-10 w-10" />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full border border-border-subtle/80 bg-obsidian/80 px-2.5 py-1 text-[11px] font-semibold text-slate-200 backdrop-blur-md">
          {product.category}
        </span>
        {!product.inStock && (
          <span className="absolute right-3 top-3 rounded-full border border-red-500/40 bg-obsidian/85 px-2.5 py-1 text-[11px] font-semibold text-red-300 backdrop-blur-md">
            Out of Stock
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-display text-base font-bold text-white transition-colors group-hover:text-gold">
          {product.name}
        </h3>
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
            className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-2 text-xs font-bold text-gold-ink transition hover:bg-gold-hover disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>
    </Link>
  );
};
