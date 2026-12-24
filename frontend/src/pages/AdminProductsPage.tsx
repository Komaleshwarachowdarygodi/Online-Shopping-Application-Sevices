import React, { useEffect, useState } from 'react';
import { Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { api, extractErrorMessage, formatCurrency } from '../api/client';
import type { ApiResponse, Product, ProductPayload } from '../types';
import { AdminLayout } from '../components/AdminLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';

const EMPTY_FORM: ProductPayload = {
  name: '',
  description: '',
  price: 0,
  quantity: 0,
  category: '',
  imageUrl: '',
};

export const AdminProductsPage: React.FC = () => {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiResponse<Product[]>>('/api/products');
      setProducts(res.data.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch products'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      quantity: product.quantity,
      category: product.category,
      imageUrl: product.imageUrl || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/api/products/${editing.id}`, form);
        showToast('Product updated', 'success');
      } else {
        await api.post('/api/products', form);
        showToast('Product created', 'success');
      }
      setModalOpen(false);
      await loadProducts();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Save failed'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await api.delete(`/api/products/${product.id}`);
      showToast('Product deleted', 'success');
      await loadProducts();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Delete failed'), 'error');
    }
  };

  const handleQuickRestock = async (product: Product, delta: number) => {
    try {
      await api.patch(`/api/products/${product.id}/stock`, { quantity: product.quantity + delta });
      showToast(`${product.name} stock set to ${product.quantity + delta}`, 'success');
      await loadProducts();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Stock update failed'), 'error');
    }
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout title="Product Inventory" subtitle="Create, edit, restock, and remove catalog products.">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name or category..."
            className="cs-input pl-10"
          />
        </div>
        <button type="button" onClick={openCreate} className="cs-btn-primary">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading products..." />
      ) : (
        <div className="cs-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-charcoal text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-surface-elevated/40">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {product.imageUrl && (
                          <img src={product.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover bg-surface-elevated" />
                        )}
                        <span className="font-semibold text-white">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">{product.category}</td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums text-gold">{formatCurrency(product.price)}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`cs-badge ${
                          product.quantity === 0
                            ? 'border-red-500/40 bg-red-500/10 text-red-300'
                            : product.quantity <= 5
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {product.quantity} units
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleQuickRestock(product, 10)}
                          className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/20"
                          title="Add 10 units"
                        >
                          +10
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          className="rounded-full border border-border-subtle p-2 text-slate-300 hover:border-gold hover:text-gold"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          className="rounded-full border border-border-subtle p-2 text-slate-300 hover:border-red-500/60 hover:text-red-300"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleSave} className="cs-card w-full max-w-lg space-y-4 p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="font-display text-xl font-bold text-white">
                {editing ? 'Edit Product' : 'New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="cs-label">Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="cs-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="cs-label">Category</label>
                <input
                  type="text"
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="cs-input"
                />
              </div>
              <div>
                <label className="cs-label">Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  className="cs-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="cs-label">Quantity</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                  className="cs-input"
                />
              </div>
              <div>
                <label className="cs-label">Image URL</label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="cs-input"
                />
              </div>
            </div>

            <div>
              <label className="cs-label">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="cs-input resize-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="cs-btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="cs-btn-primary">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};
