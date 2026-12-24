import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import type { ApiResponse, AuthResponse, User } from '../types';

interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'cartsphere_token';
const USER_KEY = 'cartsphere_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUserState] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(Boolean(localStorage.getItem(TOKEN_KEY)));

  const persistSession = useCallback((auth: AuthResponse) => {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
    setToken(auth.token);
    setUserState(auth.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUserState(null);
  }, []);

  const setUser = useCallback((updated: User) => {
    localStorage.setItem(USER_KEY, JSON.stringify(updated));
    setUserState(updated);
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const currentToken = localStorage.getItem(TOKEN_KEY);
    if (!currentToken) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get<ApiResponse<User>>('/api/users/me');
      setUser(data.data);
      return data.data;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout, setUser]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('cartsphere:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('cartsphere:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const { data } = await api.post<ApiResponse<AuthResponse>>('/api/auth/login', { email, password });
      persistSession(data.data);
      return data.data.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<User> => {
      const { data } = await api.post<ApiResponse<AuthResponse>>('/api/auth/register', payload);
      persistSession(data.data);
      return data.data.user;
    },
    [persistSession]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'ADMIN',
      loading,
      login,
      register,
      logout,
      refreshUser,
      setUser,
    }),
    [user, token, loading, login, register, logout, refreshUser, setUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
