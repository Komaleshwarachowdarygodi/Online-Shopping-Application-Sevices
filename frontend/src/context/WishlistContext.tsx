import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Product } from '../types';

const WISHLIST_KEY = 'cartsphere_wishlist';

interface WishlistContextValue {
  items: Product[];
  count: number;
  isSaved: (productId: number) => boolean;
  toggle: (product: Product) => boolean;
  remove: (productId: number) => void;
  clear: () => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<Product[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Product[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
  }, [items]);

  const isSaved = useCallback(
    (productId: number) => items.some((item) => item.id === productId),
    [items]
  );

  const toggle = useCallback((product: Product) => {
    let added = false;
    setItems((prev) => {
      if (prev.some((p) => p.id === product.id)) {
        added = false;
        return prev.filter((p) => p.id !== product.id);
      }
      added = true;
      return [product, ...prev];
    });
    return added;
  }, []);

  const remove = useCallback((productId: number) => {
    setItems((prev) => prev.filter((p) => p.id !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<WishlistContextValue>(
    () => ({ items, count: items.length, isSaved, toggle, remove, clear }),
    [items, isSaved, toggle, remove, clear]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
