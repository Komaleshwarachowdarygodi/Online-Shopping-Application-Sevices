import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import type { ApiResponse, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';

export const ProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('createdAt:desc');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const urlSearch = searchParams.get('search') || '';
  const urlCategory = searchParams.get('category') || '';

  useEffect(() => {
    setSearch(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    setCategory(urlCategory);
  }, [urlCategory]);

  useEffect(() => {
    void api
      .get<ApiResponse<string[]>>('/api/products/categories')
      .then((res) => setCategories(res.data.data))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const [sortBy, sortDir] = sort.split(':');
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category) params.set('category', category);
    if (minPrice.trim()) params.set('minPrice', minPrice.trim());
    if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
    if (inStockOnly) params.set('inStockOnly', 'true');
    params.set('sortBy', sortBy);
    params.set('sortDir', sortDir);

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<ApiResponse<Product[]>>(`/api/products?${params.toString()}`);
        setProducts(res.data.data);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load products'));
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => window.clearTimeout(timer);
  }, [search, category, minPrice, maxPrice, inStockOnly, sort]);

  const selectCategory = (cat: string) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat) next.set('category', cat);
    else next.delete('category');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white">Product Catalog</h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse live inventory with instant search, category filters, and sorting.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-[240px]">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="cs-input pl-10 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="relative flex items-center">
            <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="cs-input pl-10 pr-8"
              aria-label="Sort products"
            >
              <option value="createdAt:desc">Newest first</option>
              <option value="price:asc">Price: Low to High</option>
              <option value="price:desc">Price: High to Low</option>
              <option value="name:asc">Name: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Chips */}
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => selectCategory('')}
          className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
            category === ''
              ? 'border-gold bg-gold text-gold-ink'
              : 'border-border-subtle bg-surface text-slate-300 hover:border-slate-500 hover:text-white'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => selectCategory(cat)}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
              category.toLowerCase() === cat.toLowerCase()
                ? 'border-gold bg-gold text-gold-ink'
                : 'border-border-subtle bg-surface text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Price & Stock Filter Row */}
      <div className="mb-8 flex flex-wrap items-center gap-3 rounded-2xl border border-border-subtle bg-surface/60 px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Filters</span>
        <input
          type="number"
          min="0"
          step="1"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
          placeholder="Min $"
          className="cs-input w-28 py-2 text-xs"
          aria-label="Minimum price"
        />
        <span className="text-slate-500">–</span>
        <input
          type="number"
          min="0"
          step="1"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="Max $"
          className="cs-input w-28 py-2 text-xs"
          aria-label="Maximum price"
        />
        <label className="ml-2 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="h-4 w-4 rounded border-border-subtle bg-input-bg accent-gold"
          />
          In stock only
        </label>
        {(search || category || minPrice || maxPrice || inStockOnly) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              selectCategory('');
              setMinPrice('');
              setMaxPrice('');
              setInStockOnly(false);
            }}
            className="ml-auto text-xs font-semibold text-gold hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : error ? (
        <div className="cs-card border-red-500/40 bg-red-500/5 px-6 py-12 text-center">
          <p className="font-semibold text-red-200">{error}</p>
        </div>
      ) : products.length === 0 ? (
        <div className="cs-card px-6 py-14 text-center">
          <p className="font-display text-lg font-bold text-white">No matching products</p>
          <p className="mt-1 text-sm text-slate-400">Try clearing your search or choosing another category.</p>
          {(search || category) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                selectCategory('');
              }}
              className="cs-btn-secondary mt-5"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="mb-4 text-xs font-medium text-slate-400">
            Showing <span className="font-semibold text-slate-200">{products.length}</span> product{products.length === 1 ? '' : 's'}
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
