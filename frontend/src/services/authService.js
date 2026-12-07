import api from './api';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { supabaseDataService } from './supabaseDataService';
import { sanitizeUserForSession } from '../utils/rbac';

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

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

  // Prefer Spring Boot /auth/me when backend is reachable (auto-syncs public.users & returns authoritative role/permissions)
  try {
    const { data } = await api.get('/auth/me', {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined
    });
    if (data?.role) {
      return sanitizeUserForSession({ ...fallback, ...data, token: accessToken });
    }
  } catch {
    // Backend may be offline in frontend+Supabase direct mode; fall back to direct Supabase query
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
    const safeUser = sanitizeUserForSession(data);
    saveSession(safeUser, data.token);
    return safeUser;
  },

  async registerWithSupabase(payload, role) {
    const cleanEmail = String(payload.email || '').trim().toLowerCase();
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: payload.password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: String(payload.fullName || '').trim(),
          phone: String(payload.phone || '').trim(),
          role
        }
      }
    });

    if (error) {
      const status = error.message?.toLowerCase().includes('already') ? 409 : 400;
      const wrapped = new Error(error.message);
      wrapped.response = { status, data: { message: error.message } };
      throw wrapped;
    }

    if (data?.session?.access_token && data?.user) {
      const safeUser = await resolveSupabaseUserProfile(data.user, data.session.access_token);
      saveSession(safeUser, data.session.access_token);
      return safeUser;
    }

    // Email confirmation enabled in Supabase project: account created, awaiting verification link
    return {
      requiresEmailConfirmation: true,
      email: cleanEmail,
      fullName: String(payload.fullName || '').trim(),
      role,
      message: 'Account created. Please check your email to confirm your address before signing in.'
    };
  },

  async registerDonor(payload) {
    if (isSupabaseConfigured && supabase) {
      return this.registerWithSupabase(payload, 'DONOR');
    }
    const { data } = await api.post('/auth/register/donor', payload);
    const safeUser = sanitizeUserForSession(data);
    saveSession(safeUser, data.token);
    return safeUser;
  },

  async registerApplicant(payload) {
    if (isSupabaseConfigured && supabase) {
      return this.registerWithSupabase(payload, 'ASSISTANCE_APPLICANT');
    }
    const { data } = await api.post('/auth/register/applicant', payload);
    const safeUser = sanitizeUserForSession(data);
    saveSession(safeUser, data.token);
    return safeUser;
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
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore signOut network errors
      }
    }
    localStorage.removeItem('ngo_jwt');
    localStorage.removeItem('ngo_user');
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
