import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.fullName}!`, 'success');
      navigate(user.role === 'ADMIN' && from === '/' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="cs-card w-full max-w-md p-7 sm:p-9">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to store
          </Link>
          <BrandLogo compact />
        </div>

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">Welcome back</h1>
        <p className="mt-1.5 text-sm text-slate-400">Sign in to manage orders, cart, and account settings.</p>

        {/* Tab Bar matching reference screenshot */}
        <div className="mt-7 grid grid-cols-2 border-b border-border-subtle">
          <span className="border-b-2 border-gold pb-3 text-center text-sm font-bold text-white">
            Sign In
          </span>
          <Link
            to="/register"
            className="border-b-2 border-transparent pb-3 text-center text-sm font-medium text-slate-400 transition hover:text-slate-200"
          >
            Create Account
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="cs-label">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="cs-input"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="cs-label">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="cs-input pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="cs-btn-primary w-full py-3.5 text-sm">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="mt-6 flex items-center gap-2 rounded-xl border border-border-subtle/80 bg-charcoal/80 px-3.5 py-2.5 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 shrink-0 text-gold" />
          Protected by BCrypt password hashing &amp; signed HS256 JWT tokens.
        </div>

        <p className="mt-5 text-center text-xs text-slate-400">
          New to CartSphere?{' '}
          <Link to="/register" className="font-semibold text-gold hover:text-gold-hover">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};
