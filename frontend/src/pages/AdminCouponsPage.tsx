import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Tag, Trash2 } from 'lucide-react';
import { api, extractErrorMessage, formatCurrency, formatDate } from '../api/client';
import type { ApiResponse, Coupon } from '../types';
import { AdminLayout } from '../components/AdminLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';

export const AdminCouponsPage: React.FC = () => {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('0');

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiResponse<Coupon[]>>('/api/orders/coupons');
      setCoupons(res.data.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load promo codes'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCoupons();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/api/orders/coupons', {
        code: code.trim().toUpperCase(),
        description: description.trim() || null,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount || 0),
        active: true,
      });
      setCode('');
      setDescription('');
      setDiscountValue('10');
      setMinOrderAmount('0');
      showToast('Promo code created!', 'success');
      await loadCoupons();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not create promo code'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    if (!window.confirm(`Delete promo code "${coupon.code}"?`)) return;
    try {
      await api.delete(`/api/orders/coupons/${coupon.id}`);
      showToast(`Deleted ${coupon.code}`, 'info');
      await loadCoupons();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Delete failed'), 'error');
    }
  };

  return (
    <AdminLayout title="Promo Codes & Coupons" subtitle="Create and manage checkout discount codes synced to Order Service.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreate} className="cs-card space-y-4 p-6 lg:col-span-4">
          <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
            <Tag className="h-4 w-4 text-gold" />
            <h2 className="font-display text-base font-bold text-white">New Promo Code</h2>
          </div>

          <div>
            <label className="cs-label">Code</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. FESTIVE25"
              className="cs-input uppercase"
            />
          </div>

          <div>
            <label className="cs-label">Description</label>
            <input
              type="text"
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="25% off orders above $120"
              className="cs-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="cs-label">Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'PERCENTAGE' | 'FIXED')}
                className="cs-input"
              >
                <option value="PERCENTAGE">Percent (%)</option>
                <option value="FIXED">Fixed ($)</option>
              </select>
            </div>
            <div>
              <label className="cs-label">Value</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={discountType === 'PERCENTAGE' ? '90' : undefined}
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="cs-input"
              />
            </div>
          </div>

          <div>
            <label className="cs-label">Minimum Order ($)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="cs-input"
            />
          </div>

          <button type="submit" disabled={saving} className="cs-btn-primary w-full">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create Promo Code
          </button>
        </form>

        <div className="lg:col-span-8">
          {loading ? (
            <LoadingSpinner label="Loading promo codes..." />
          ) : coupons.length === 0 ? (
            <div className="cs-card p-12 text-center text-sm text-slate-400">
              No promo codes yet. Create one using the form.
            </div>
          ) : (
            <div className="cs-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-charcoal text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-3">Code</th>
                      <th className="px-5 py-3">Discount</th>
                      <th className="px-5 py-3">Min Order</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Created</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {coupons.map((c) => (
                      <tr key={c.id} className="hover:bg-surface-elevated/40">
                        <td className="px-5 py-3.5">
                          <p className="font-mono text-xs font-bold text-gold">{c.code}</p>
                          {c.description && <p className="text-[11px] text-slate-400">{c.description}</p>}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-white">
                          {c.discountType === 'PERCENTAGE'
                            ? `${c.discountValue}% off`
                            : `${formatCurrency(c.discountValue)} off`}
                        </td>
                        <td className="px-5 py-3.5 tabular-nums text-slate-300">
                          {formatCurrency(c.minOrderAmount)}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`cs-badge ${
                              c.active
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                : 'border-red-500/40 bg-red-500/10 text-red-300'
                            }`}
                          >
                            {c.active ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-400">{formatDate(c.createdAt)}</td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDelete(c)}
                            className="rounded-full border border-border-subtle p-2 text-slate-300 hover:border-red-500/60 hover:text-red-300"
                            aria-label={`Delete ${c.code}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};
