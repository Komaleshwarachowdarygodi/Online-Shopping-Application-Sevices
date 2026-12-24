import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { ProductCard } from '../components/ProductCard';

export const WishlistPage: React.FC = () => {
  const { items, clear } = useWishlist();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const handleMoveAllToCart = () => {
    let moved = 0;
    for (const product of items) {
      if (product.inStock) {
        addItem(product, 1);
        moved++;
      }
    }
    if (moved > 0) {
      showToast(`Added ${moved} saved item${moved === 1 ? '' : 's'} to your cart`, 'success');
    } else {
      showToast('No in-stock items to move to cart', 'info');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">Saved Collection</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">Your Wishlist</h1>
          <p className="mt-1 text-sm text-slate-400">
            {items.length} saved product{items.length === 1 ? '' : 's'} ready when you are.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={handleMoveAllToCart} className="cs-btn-primary py-2.5 text-xs">
              <ShoppingCart className="h-3.5 w-3.5" /> Move In-Stock to Cart
            </button>
            <button
              type="button"
              onClick={() => {
                clear();
                showToast('Wishlist cleared', 'info');
              }}
              className="cs-btn-secondary py-2.5 text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="cs-card mx-auto max-w-xl space-y-5 p-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-border-subtle bg-input-bg text-gold">
            <Heart className="h-8 w-8" />
          </span>
          <h2 className="font-display text-2xl font-bold text-white">Nothing saved yet</h2>
          <p className="text-sm text-slate-400">
            Tap the heart icon on any product to bookmark it for later.
          </p>
          <Link to="/products" className="cs-btn-primary">
            Explore Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
