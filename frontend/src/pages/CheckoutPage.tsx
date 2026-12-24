import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, Lock, MapPin, Tag, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage, formatCurrency } from '../api/client';
import type { ApiResponse, Coupon, CouponValidation, Order } from '../types';

export const CheckoutPage: React.FC = () => {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [shippingPhone, setShippingPhone] = useState(user?.phone || '');
  const [promoInput, setPromoInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidation | null>(null);
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api
      .get<ApiResponse<Coupon[]>>('/api/orders/coupons/active')
      .then((res) => setAvailableCoupons(res.data.data))
      .catch(() => setAvailableCoupons([]));
  }, []);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="cs-card space-y-4 p-10">
          <h1 className="font-display text-2xl font-bold text-white">Nothing to check out</h1>
          <p className="text-sm text-slate-400">Add products to your cart before placing an order.</p>
          <Link to="/products" className="cs-btn-primary">Shop Catalog</Link>
        </div>
      </div>
    );
  }

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? promoInput).trim();
    if (!code) return;
    setPromoInput(code.toUpperCase());
    setCouponError(null);
    setApplyingCoupon(true);
    try {
      const res = await api.post<ApiResponse<CouponValidation>>('/api/orders/validate-coupon', {
        code,
        subtotal,
      });
      setAppliedCoupon(res.data.data);
      showToast(`Applied ${res.data.data.code} — saved ${formatCurrency(res.data.data.discountAmount)}!`, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(extractErrorMessage(err, 'Invalid promo code'));
    } finally {
      setApplyingCoupon(false);
    }
  };

  const finalTotal = appliedCoupon ? appliedCoupon.finalTotal : subtotal;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
        shippingAddress: shippingAddress.trim(),
        shippingPhone: shippingPhone.trim(),
        couponCode: appliedCoupon?.code || null,
      };
      const res = await api.post<ApiResponse<Order>>('/api/orders', payload);
      const order = res.data.data;
      clearCart();
      showToast(`Order ${order.orderNumber} reserved! Complete payment next.`, 'success');
      navigate(`/payment/${order.id}`, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to place order'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/cart" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-gold">
        <ArrowLeft className="h-4 w-4" /> Back to cart
      </Link>
      <h1 className="mb-8 font-display text-3xl font-extrabold text-white">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="cs-card space-y-5 p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2.5 border-b border-border-subtle pb-4">
            <MapPin className="h-5 w-5 text-gold" />
            <h2 className="font-display text-lg font-bold text-white">Shipping Details</h2>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="ship-address" className="cs-label">
              Delivery Address
            </label>
            <textarea
              id="ship-address"
              required
              rows={3}
              maxLength={500}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="House/Flat no., Street, City, State, PIN Code"
              className="cs-input resize-none"
            />
          </div>

          <div>
            <label htmlFor="ship-phone" className="cs-label">
              Contact Phone
            </label>
            <input
              id="ship-phone"
              type="tel"
              required
              maxLength={20}
              value={shippingPhone}
              onChange={(e) => setShippingPhone(e.target.value)}
              placeholder="e.g. +91 9876543210"
              className="cs-input"
            />
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-charcoal/80 px-4 py-3 text-xs text-slate-400">
            <Lock className="h-4 w-4 shrink-0 text-gold" />
            Placing this order atomically reserves inventory and validates any promo discount server-side.
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="cs-card space-y-5 p-6">
            <h2 className="font-display text-lg font-bold text-white">Items ({items.length})</h2>
            <div className="max-h-60 space-y-3 overflow-y-auto pr-1">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-100">{product.name}</p>
                    <p className="text-xs text-slate-400">
                      Qty {quantity} &times; {formatCurrency(product.price)}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-white">
                    {formatCurrency(product.price * quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo Code Box */}
            <div className="space-y-2.5 border-t border-border-subtle pt-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Tag className="h-3.5 w-3.5 text-gold" /> Promo Code
              </div>
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2 text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      <strong>{appliedCoupon.code}</strong> applied (-{formatCurrency(appliedCoupon.discountAmount)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setPromoInput('');
                    }}
                    className="text-emerald-200 hover:text-white"
                    aria-label="Remove promo code"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. WELCOME10)"
                    className="cs-input py-2.5 text-xs uppercase"
                  />
                  <button
                    type="button"
                    disabled={applyingCoupon || !promoInput.trim()}
                    onClick={() => void handleApplyCoupon()}
                    className="cs-btn-secondary shrink-0 py-2.5 px-4 text-xs"
                  >
                    {applyingCoupon ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Apply'}
                  </button>
                </div>
              )}
              {couponError && <p className="text-[11px] font-medium text-red-300">{couponError}</p>}
              {!appliedCoupon && availableCoupons.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {availableCoupons.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => void handleApplyCoupon(c.code)}
                      className="rounded-full border border-dashed border-gold/40 bg-gold/5 px-2.5 py-1 text-[10px] font-bold text-gold transition hover:bg-gold/15"
                      title={c.description || ''}
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-border-subtle pt-4 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-300">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span className="tabular-nums">-{formatCurrency(appliedCoupon.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>Shipping</span>
                <span className="font-medium text-emerald-300">Free</span>
              </div>
              <div className="flex justify-between border-t border-border-subtle/70 pt-3 font-bold text-white">
                <span>Order Total</span>
                <span className="font-display text-xl tabular-nums text-gold">
                  {formatCurrency(finalTotal)}
                </span>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="cs-btn-primary w-full py-3.5">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Reserving stock &amp; placing order...
                </>
              ) : (
                `Place Order (${formatCurrency(finalTotal)})`
              )}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
};
