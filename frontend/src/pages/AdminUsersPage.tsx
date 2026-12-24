import React, { useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { api, extractErrorMessage, formatDate } from '../api/client';
import type { ApiResponse, Role, User } from '../types';
import { AdminLayout } from '../components/AdminLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const AdminUsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadUsers = async (query = search) => {
    setLoading(true);
    try {
      const qs = query.trim() ? `?search=${encodeURIComponent(query.trim())}` : '';
      const res = await api.get<ApiResponse<User[]>>(`/api/users${qs}`);
      setUsers(res.data.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load users'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => void loadUsers(search), 200);
    return () => window.clearTimeout(timer);
  }, [search]);

  const handleDelete = async (user: User) => {
    if (!window.confirm(`Delete user "${user.email}"?`)) return;
    try {
      await api.delete(`/api/users/${user.id}`);
      showToast('User deleted', 'success');
      await loadUsers(search);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete user'), 'error');
    }
  };

  const handleRoleChange = async (userId: number, role: Role) => {
    try {
      await api.put(`/api/users/${userId}/role`, { role });
      showToast('User role updated', 'success');
      await loadUsers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update role'), 'error');
    }
  };

  return (
    <AdminLayout title="Users & Roles" subtitle="View registered accounts and manage role-based access.">
      <div className="relative max-w-xs">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or email..."
          className="cs-input pl-10"
        />
      </div>
      {loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : (
        <div className="cs-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-charcoal text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-elevated/40">
                    <td className="px-5 py-3.5 font-semibold text-white">{u.fullName}</td>
                    <td className="px-5 py-3.5 text-slate-300">{u.email}</td>
                    <td className="px-5 py-3.5 text-slate-400">{u.phone || '—'}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={u.role}
                        disabled={currentUser?.id === u.id}
                        onChange={(e) => void handleRoleChange(u.id, e.target.value as Role)}
                        className="cs-input py-1.5 text-xs"
                        aria-label={`Role for ${u.email}`}
                      >
                        <option value="CUSTOMER">CUSTOMER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={currentUser?.id === u.id}
                        onClick={() => void handleDelete(u)}
                        className="rounded-full border border-border-subtle p-2 text-slate-300 transition hover:border-red-500/60 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label={`Delete ${u.email}`}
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
    </AdminLayout>
  );
};
