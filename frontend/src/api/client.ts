import axios, { AxiosError } from 'axios';
import type { ApiResponse } from '../types';

const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').trim().replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 90000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cartsphere_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse<unknown>>) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/api/auth/login') && !url.includes('/api/auth/register')) {
        localStorage.removeItem('cartsphere_token');
        localStorage.removeItem('cartsphere_user');
        window.dispatchEvent(new Event('cartsphere:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError<ApiResponse<Record<string, string> | null>>(error)) {
    const payload = error.response?.data;
    if (payload?.data && typeof payload.data === 'object') {
      const firstError = Object.values(payload.data)[0];
      if (firstError) return firstError;
    }
    if (payload?.message) {
      return payload.message;
    }
    if (error.code === 'ECONNABORTED') {
      return 'Request timed out. Free-tier servers can take ~45s to wake up — please retry.';
    }
    if (!error.response) {
      return 'Cannot reach the CartSphere API Gateway. If hosted on a free tier, wait ~30s for wake-up and try again.';
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
