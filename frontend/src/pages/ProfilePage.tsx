import React, { useState } from 'react';
import { KeyRound, Loader2, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage, formatDate } from '../api/client';
import type { ApiResponse, User } from '../types';

export const ProfilePage: React.FC = () => {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put<ApiResponse<User>>('/api/users/me', {
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
      });
      setUser(res.data.data);
      showToast('Profile updated successfully', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update profile'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await api.put('/api/users/me/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated successfully', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to change password'), 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="cs-card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold/15 text-gold">
            <UserIcon className="h-7 w-7" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white">{user.fullName}</h1>
            <p className="text-sm text-slate-400">{user.email}</p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span className="cs-badge border-gold/40 bg-gold/10 text-gold">
            <ShieldCheck className="h-3.5 w-3.5" /> {user.role}
          </span>
          <span className="text-xs text-slate-500">Joined {formatDate(user.createdAt)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form onSubmit={handleSaveProfile} className="cs-card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold text-white">Profile Details</h2>
          <div>
            <label htmlFor="prof-name" className="cs-label">Full Name</label>
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="cs-input"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="cs-label">Phone</label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Optional mobile number"
              className="cs-input"
            />
          </div>
          <div>
            <label htmlFor="prof-address" className="cs-label">Default Shipping Address</label>
            <textarea
              id="prof-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Saved address prefills checkout automatically"
              className="cs-input resize-none"
            />
          </div>
          <button type="submit" disabled={savingProfile} className="cs-btn-primary w-full">
            {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />} Save Changes
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="cs-card space-y-4 p-6">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-gold" />
            <h2 className="font-display text-lg font-bold text-white">Security &amp; Password</h2>
          </div>
          <div>
            <label htmlFor="pwd-current" className="cs-label">Current Password</label>
            <input
              id="pwd-current"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="cs-input"
            />
          </div>
          <div>
            <label htmlFor="pwd-new" className="cs-label">New Password</label>
            <input
              id="pwd-new"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="cs-input"
            />
          </div>
          <button type="submit" disabled={savingPwd} className="cs-btn-secondary w-full">
            {savingPwd && <Loader2 className="h-4 w-4 animate-spin" />} Update Password
          </button>
        </form>
      </div>
    </div>
  );
};
