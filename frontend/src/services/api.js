import axios from 'axios';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();

const api = axios.create({
  baseURL: apiBaseUrl || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000
});

function decodeJwtExp(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return 0;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Number(payload?.exp || 0);
  } catch {
    return 0;
  }
}

function isTokenFresh(token) {
  if (!token) return false;
  const exp = decodeJwtExp(token);
  if (!exp) return true;
  return exp * 1000 > Date.now() + 60_000;
}

function getSupabaseSessionWithTimeout(ms = 1200) {
  return Promise.race([
    supabase.auth.getSession(),
    new Promise((resolve) => setTimeout(() => resolve({ data: null }), ms))
  ]);
}

api.interceptors.request.use(async (config) => {
  let token = localStorage.getItem('ngo_jwt');

  if (isSupabaseConfigured && supabase && !isTokenFresh(token)) {
    try {
      const { data } = await getSupabaseSessionWithTimeout(1200);
      if (data?.session?.access_token) {
        token = data.session.access_token;
        localStorage.setItem('ngo_jwt', token);
      }
    } catch {
      // Fallback to stored token
    }
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const originalConfig = error?.config || {};
    const requestUrl = String(originalConfig.url || '');

    if (
      status === 401
      && !originalConfig._retried
      && !requestUrl.includes('/auth/login')
      && !requestUrl.includes('/auth/register')
    ) {
      originalConfig._retried = true;
      if (isSupabaseConfigured && supabase) {
        try {
          const { data } = await supabase.auth.refreshSession();
          if (data?.session?.access_token) {
            localStorage.setItem('ngo_jwt', data.session.access_token);
            originalConfig.headers = {
              ...(originalConfig.headers || {}),
              Authorization: `Bearer ${data.session.access_token}`
            };
            return api(originalConfig);
          }
        } catch {
          // Refresh failed; clear stale session below
        }
      }
      localStorage.removeItem('ngo_jwt');
      localStorage.removeItem('ngo_user');
    }

    if (error?.code === 'ECONNABORTED' || /timeout of \d+ms exceeded/i.test(String(error?.message || ''))) {
      error.message = 'The server took too long to respond. Please check your connection and try again.';
    }

    return Promise.reject(error);
  }
);

export default api;
