import axios from 'axios';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();

const api = axios.create({
  baseURL: apiBaseUrl || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000
});

api.interceptors.request.use(async (config) => {
  let token = localStorage.getItem('ngo_jwt');

  if (isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.access_token) {
        token = data.session.access_token;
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
  (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url || '');
    if (status === 401 && !requestUrl.includes('/auth/login')) {
      localStorage.removeItem('ngo_jwt');
      localStorage.removeItem('ngo_user');
    }
    return Promise.reject(error);
  }
);

export default api;
