import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import type { ApiResponse } from './types';

const TOKEN_KEY = 'cartsphere_jwt_token';
const API_URL_KEY = 'cartsphere_api_base_url';

function defaultBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv.trim().replace(/\/+$/, '');
  }
  if (Platform.OS === 'android') return 'http://10.0.2.2:8080';
  return 'http://localhost:8080';
}

export const DEFAULT_API_BASE_URL = defaultBaseUrl();
export let API_BASE_URL = DEFAULT_API_BASE_URL;

let cachedToken: string | null = null;
let urlHydrated = false;
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

export async function getApiBaseUrl(): Promise<string> {
  if (!urlHydrated) {
    urlHydrated = true;
    try {
      const saved = await AsyncStorage.getItem(API_URL_KEY);
      if (saved && saved.trim().length > 0) {
        API_BASE_URL = saved.trim().replace(/\/+$/, '');
      }
    } catch {
      // fall back to default
    }
  }
  return API_BASE_URL;
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (!cleaned) {
    API_BASE_URL = DEFAULT_API_BASE_URL;
    await AsyncStorage.removeItem(API_URL_KEY);
    return API_BASE_URL;
  }
  if (!/^https?:\/\/.+/i.test(cleaned)) {
    throw new Error('Server URL must start with http:// or https://');
  }
  API_BASE_URL = cleaned;
  urlHydrated = true;
  await AsyncStorage.setItem(API_URL_KEY, cleaned);
  return API_BASE_URL;
}

export async function getStoredToken(): Promise<string | null> {
  if (cachedToken) return cachedToken;
  try {
    const token =
      Platform.OS === 'web'
        ? await AsyncStorage.getItem(TOKEN_KEY)
        : await SecureStore.getItemAsync(TOKEN_KEY);
    cachedToken = token;
    return token;
  } catch {
    return null;
  }
}

export async function saveStoredToken(token: string | null): Promise<void> {
  cachedToken = token;
  try {
    if (Platform.OS === 'web') {
      if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
      else await AsyncStorage.removeItem(TOKEN_KEY);
    } else {
      if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
      else await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors on unsupported environments
  }
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<ApiResponse<T>> {
  const { method = 'GET', body, auth = true } = options;
  const baseUrl = await getApiBaseUrl();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (auth) {
    const token = await getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    let json: ApiResponse<T> | null = null;
    try {
      json = text ? (JSON.parse(text) as ApiResponse<T>) : null;
    } catch {
      json = null;
    }

    if (response.status === 401 && auth && !path.includes('/api/auth/')) {
      onUnauthorized?.();
    }

    if (!response.ok) {
      const validationData = json?.data;
      if (validationData && typeof validationData === 'object') {
        const firstVal = Object.values(validationData as Record<string, unknown>)[0];
        if (typeof firstVal === 'string') {
          throw new Error(firstVal);
        }
      }
      throw new Error(json?.message || `Request failed (HTTP ${response.status})`);
    }

    if (!json) {
      throw new Error('Server returned an empty response.');
    }
    return json;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Request timed out reaching ${baseUrl}`);
    }
    if (err instanceof TypeError) {
      throw new Error(
        `Cannot reach API Gateway at ${baseUrl}. Open Account → Server URL to switch between Wi-Fi, USB, or your cloud URL.`
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export function formatCurrency(value: number): string {
  return `$${Number(value || 0).toFixed(2)}`;
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}
