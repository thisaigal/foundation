import api from './api';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { supabaseDataService } from './supabaseDataService';
import { sanitizeUserForSession } from '../utils/rbac';

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

const isExternalApiConfigured = () => {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim();
  return /^https?:\/\//i.test(configured);
};

async function resolveSupabaseUserProfile(supabaseUser, accessToken) {
  const meta = supabaseUser?.user_metadata || {};
  const fallback = {
    supabaseAuthId: supabaseUser?.id,
    email: supabaseUser?.email || '',
    fullName: meta.full_name || supabaseUser?.email?.split('@')[0] || 'Supporter',
    phone: meta.phone || '',
    role: meta.role === 'ASSISTANCE_APPLICANT' ? 'ASSISTANCE_APPLICANT' : 'DONOR',
    permissions: [],
    active: true
  };

  // Prefer Spring Boot /auth/me when an external Spring Boot backend URL is configured
  if (isExternalApiConfigured()) {
    try {
      const { data } = await api.get('/auth/me', {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined
      });
      if (data && typeof data === 'object' && data.role) {
        return sanitizeUserForSession({ ...fallback, ...data, token: accessToken });
      }
    } catch {
      // Backend may be offline in frontend+Supabase direct mode; fall back to direct Supabase query
    }
  }

  const dbProfile = await supabaseDataService.fetchUserProfile({
    supabaseAuthId: supabaseUser?.id,
    email: supabaseUser?.email
  });

  if (dbProfile) {
    if (dbProfile.active === false) {
      await supabase.auth.signOut();
      throw new Error('This account has been deactivated by an administrator.');
    }
    return sanitizeUserForSession({ ...dbProfile, token: accessToken });
  }

  return sanitizeUserForSession({ ...fallback, token: accessToken });
}

function saveSession(safeUser, token) {
  if (token) localStorage.setItem('ngo_jwt', token);
  if (safeUser) localStorage.setItem('ngo_user', JSON.stringify(safeUser));
}

export const authService = {
  async login(identifier, password) {
    const clean = String(identifier || '').trim();

    if (isSupabaseConfigured && supabase && isEmail(clean)) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: clean.toLowerCase(),
          password
        });
        if (!error && data?.user && data?.session) {
          const safeUser = await resolveSupabaseUserProfile(data.user, data.session.access_token);
          saveSession(safeUser, data.session.access_token);
          return safeUser;
        }
        if (error && !error.message?.toLowerCase().includes('fetch')) {
          // If Supabase explicitly rejected credentials, still check Spring Boot for migrated legacy BCrypt users
          try {
            const { data: apiData } = await api.post('/auth/login', { email: clean, password });
            const safeUser = sanitizeUserForSession(apiData);
            saveSession(safeUser, apiData.token);
            return safeUser;
          } catch (backendErr) {
            if (backendErr?.response?.status === 401 || backendErr?.response?.status === 403) {
              throw backendErr;
            }
            const err = new Error(error.message || 'Invalid credentials.');
            err.response = { status: 401, data: { message: error.message } };
            throw err;
          }
        }
      } catch (err) {
        if (err?.response?.status === 401 || err?.response?.status === 403 || err?.message?.includes('deactivated')) {
          throw err;
        }
      }
    }

    const { data } = await api.post('/auth/login', { email: clean, password });
    if (isSupabaseConfigured && supabase && data?.token && data?.refreshToken) {
      try {
        await supabase.auth.setSession({
          access_token: data.token,
          refresh_token: data.refreshToken
        });
      } catch {
        // Ignore if session hydration fails; token is persisted below
      }
    }
    const safeUser = sanitizeUserForSession(data);
    saveSession(safeUser, data.token);
    return safeUser;
  },

  async registerWithServerOrSupabase(payload, role) {
    try {
      const { data } = await api.post('/auth/register', { ...payload, role });
      if (data?.requiresEmailConfirmation) {
        return data;
      }
      if (isSupabaseConfigured && supabase && data?.token && data?.refreshToken) {
        await supabase.auth.setSession({
          access_token: data.token,
          refresh_token: data.refreshToken
        }).catch(() => {});
      }
      const safeUser = sanitizeUserForSession(data);
      saveSession(safeUser, data.token);
      return safeUser;
    } catch (err) {
      const status = err?.response?.status;
      if (status === 400 || status === 409 || status === 429) {
        throw new Error(err?.response?.data?.message || 'Unable to register with those details.');
      }
      if (isExternalApiConfigured()) {
        const legacyPath = role === 'ASSISTANCE_APPLICANT' ? '/auth/register/applicant' : '/auth/register/donor';
        const { data } = await api.post(legacyPath, payload);
        const safeUser = sanitizeUserForSession(data);
        saveSession(safeUser, data.token);
        return safeUser;
      }
      throw new Error(err?.response?.data?.message || err?.message || 'Registration failed.');
    }
  },

  async registerDonor(payload) {
    return this.registerWithServerOrSupabase(payload, 'DONOR');
  },

  async registerApplicant(payload) {
    return this.registerWithServerOrSupabase(payload, 'ASSISTANCE_APPLICANT');
  },

  async forgotPassword(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`
      });
      if (error) {
        throw new Error(error.message || 'Unable to send reset email.');
      }
      return {
        message: 'If an account exists for that email, a Supabase password recovery link has been sent.'
      };
    }
    const { data } = await api.post('/auth/forgot-password', { email: cleanEmail });
    return data;
  },

  async resetPassword(token, newPassword) {
    if (isSupabaseConfigured && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) {
          throw new Error(error.message || 'Unable to update password.');
        }
        return { message: 'Password updated securely via Supabase Auth. You may now sign in.' };
      }
    }
    const { data } = await api.post('/auth/reset-password', { token, newPassword });
    return data;
  },

  async syncActiveSupabaseSession() {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data } = await supabase.auth.getSession();
    if (!data?.session?.user) return null;
    const safeUser = await resolveSupabaseUserProfile(data.session.user, data.session.access_token);
    saveSession(safeUser, data.session.access_token);
    return safeUser;
  },

  async logout() {
    localStorage.removeItem('ngo_jwt');
    localStorage.removeItem('ngo_user');
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore signOut network errors
      }
    }
  },

  getCurrentUser() {
    try {
      const raw = localStorage.getItem('ngo_user');
      return raw ? sanitizeUserForSession(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }
};
