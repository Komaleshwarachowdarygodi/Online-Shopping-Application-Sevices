import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MessageSquare, Star, Trash2 } from 'lucide-react';
import { api, extractErrorMessage, formatDate } from '../api/client';
import type { ApiResponse, ProductReview, ReviewSummary } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const StarRow: React.FC<{ value: number; size?: string }> = ({ value, size = 'h-4 w-4' }) => (
  <div className="inline-flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        className={`${size} ${star <= Math.round(value) ? 'fill-gold text-gold' : 'text-slate-600'}`}
      />
    ))}
  </div>
);

export const ProductReviews: React.FC<{ productId: number }> = ({ productId }) => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { showToast } = useToast();

  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiResponse<ReviewSummary>>(`/api/products/${productId}/reviews`);
      setSummary(res.data.data);
    } catch {
      setSummary({ averageRating: 0, totalReviews: 0, distribution: {}, reviews: [] });
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/api/products/${productId}/reviews`, {
        rating,
        title: title.trim() || undefined,
        comment: comment.trim(),
      });
      setTitle('');
      setComment('');
      showToast('Your review has been saved!', 'success');
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not submit review'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (review: ProductReview) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await api.delete(`/api/products/${productId}/reviews/${review.id}`);
      showToast('Review removed', 'info');
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not delete review'), 'error');
    }
  };

  const total = summary?.totalReviews || 0;

  return (
    <section className="cs-card p-6 sm:p-8 space-y-8">
      <div className="flex flex-col gap-2 border-b border-border-subtle pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">Customer Feedback</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-white">Reviews &amp; Ratings</h2>
        </div>
        {total > 0 && (
          <div className="flex items-center gap-2.5">
            <StarRow value={summary?.averageRating || 0} size="h-4 w-4" />
            <span className="font-display text-lg font-extrabold text-white">
              {(summary?.averageRating || 0).toFixed(1)}
            </span>
            <span className="text-xs text-slate-400">({total} review{total === 1 ? '' : 's'})</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Rating Breakdown + Form */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-border-subtle bg-charcoal/70 p-5 space-y-2.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = summary?.distribution?.[String(star)] || 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-xs">
                  <span className="w-8 font-semibold text-slate-300">{star} ★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-elevated">
                    <div
                      className="h-full rounded-full bg-gold transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-7 text-right tabular-nums text-slate-400">{count}</span>
                </div>
              );
            })}
          </div>

          {isAuthenticated ? (
            <form onSubmit={handleSubmit} className="rounded-2xl border border-border-subtle bg-charcoal/70 p-5 space-y-4">
              <h3 className="font-display text-sm font-bold text-white">Write a Review</h3>
              <div>
                <p className="cs-label">Your Rating</p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 transition hover:scale-110"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`h-6 w-6 ${star <= rating ? 'fill-gold text-gold' : 'text-slate-600'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="rev-title" className="cs-label">Headline (optional)</label>
                <input
                  id="rev-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Summarize your experience"
                  className="cs-input py-2.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="rev-comment" className="cs-label">Review</label>
                <textarea
                  id="rev-comment"
                  required
                  minLength={3}
                  maxLength={1000}
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share build quality, value, or fit..."
                  className="cs-input resize-none py-2.5 text-xs"
                />
              </div>
              <button type="submit" disabled={submitting} className="cs-btn-primary w-full py-2.5 text-xs">
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Post Review
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-border-subtle bg-charcoal/70 p-5 text-center space-y-3">
              <p className="text-xs text-slate-400">Sign in to leave a verified rating and review.</p>
              <Link to="/login" className="cs-btn-secondary py-2 px-5 text-xs">
                Sign In to Review
              </Link>
            </div>
          )}
        </div>

        {/* Review List */}
        <div className="space-y-4 lg:col-span-7">
          {loading ? (
            <div className="space-y-3">
              <div className="cs-skeleton h-24 rounded-2xl" />
              <div className="cs-skeleton h-24 rounded-2xl" />
            </div>
          ) : !summary || summary.reviews.length === 0 ? (
            <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border-subtle bg-charcoal/40 p-8 text-center">
              <MessageSquare className="h-8 w-8 text-slate-500" />
              <p className="font-display text-sm font-bold text-slate-200">No reviews yet</p>
              <p className="text-xs text-slate-400">Be the first to share your thoughts on this product.</p>
            </div>
          ) : (
            summary.reviews.map((rev) => {
              const canDelete = isAdmin || (user && rev.userId === user.id);
              return (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-border-subtle bg-charcoal/60 p-5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/15 text-xs font-extrabold text-gold">
                        {rev.userName.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{rev.userName}</p>
                        <div className="flex items-center gap-2">
                          <StarRow value={rev.rating} size="h-3.5 w-3.5" />
                          <span className="text-[11px] text-slate-500">{formatDate(rev.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(rev)}
                        className="text-slate-500 transition hover:text-red-300"
                        aria-label="Delete review"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {rev.title && <h4 className="font-display text-sm font-bold text-slate-100">{rev.title}</h4>}
                  <p className="text-xs leading-relaxed text-slate-300">{rev.comment}</p>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
};
