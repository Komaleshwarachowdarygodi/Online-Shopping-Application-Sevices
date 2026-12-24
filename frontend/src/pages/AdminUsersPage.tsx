import React, { useEffect, useState } from 'react';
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
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiResponse<User[]>>('/api/users');
      setUsers(res.data.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load users'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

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
