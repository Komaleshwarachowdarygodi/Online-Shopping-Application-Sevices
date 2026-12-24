import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      setError('Please accept the terms and demo disclaimer to continue.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const user = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
      });
      showToast(`Welcome to CartSphere, ${user.fullName}!`, 'success');
      navigate('/products', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create your account.'));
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

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">Create an account</h1>
        <p className="mt-1.5 text-sm text-slate-400">Shop smarter with real-time order tracking.</p>

        {/* Tab Bar matching reference screenshot */}
        <div className="mt-7 grid grid-cols-2 border-b border-border-subtle">
          <Link
            to="/login"
            className="border-b-2 border-transparent pb-3 text-center text-sm font-medium text-slate-400 transition hover:text-slate-200"
          >
            Sign In
          </Link>
          <span className="border-b-2 border-gold pb-3 text-center text-sm font-bold text-white">
            Create Account
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reg-name" className="cs-label">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="cs-input"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="cs-label">
              Email
            </label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-phone" className="cs-label">
              Mobile Phone <span className="text-slate-500">(optional)</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 9876543210"
              className="cs-input"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="cs-label">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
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

          <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs leading-relaxed text-slate-300">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border-subtle bg-input-bg accent-gold"
            />
            <span>
              I have read and agree to the{' '}
              <span className="font-semibold text-gold">CartSphere Terms</span> and understand that checkout payments are{' '}
              <span className="font-semibold text-gold">simulated for demo purposes</span>.
            </span>
          </label>

          <button type="submit" disabled={submitting} className="cs-btn-primary mt-2 w-full py-3.5 text-sm">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Creating account...
              </>
            ) : (
              'Sign Up'
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-gold hover:text-gold-hover">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
