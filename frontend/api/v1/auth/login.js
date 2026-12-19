import { createClient } from '@supabase/supabase-js';
import {
  enforceRateLimit,
  getSupabaseAdmin,
  readJsonBody,
  sendError,
  verifyRealEmailAddress
} from '../../_lib/serverContext.js';

function getSupabasePublicKey() {
  return (
    process.env.SUPABASE_ANON_KEY
    || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
    || process.env.VITE_SUPABASE_ANON_KEY
    || ''
  ).trim();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const identifier = String(body.email || body.identifier || '').trim();
    const password = String(body.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Email / Unique ID and password are required.' });
    }

    enforceRateLimit(req, { keyPrefix: 'auth-login', max: 20, windowMs: 60 * 1000 });

    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
    const publicKey = getSupabasePublicKey();
    if (!supabaseUrl || !publicKey) {
      return res.status(503).json({ message: 'Supabase authentication is not configured.' });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const looksLikeEmail = identifier.includes('@');

    let profileQuery = supabaseAdmin
      .from('users')
      .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, role:roles(name)');

    profileQuery = looksLikeEmail
      ? profileQuery.ilike('email', identifier.toLowerCase())
      : profileQuery.ilike('unique_id', identifier.toUpperCase());

    const [, profileRes] = await Promise.all([
      looksLikeEmail ? verifyRealEmailAddress(identifier) : Promise.resolve(null),
      profileQuery.maybeSingle()
    ]);

    const profile = profileRes?.data || null;
    if (!profile || !profile.email) {
      return res.status(401).json({ message: 'No active account found for that email or Unique ID. If your account was deleted, please create a new account.' });
    }
    const emailToSignIn = profile.email;
    if (!looksLikeEmail) {
      await verifyRealEmailAddress(emailToSignIn);
    }
    if (profile.active === false) {
      return res.status(403).json({ message: 'This account has been deactivated by an administrator.' });
    }

    const authClient = createClient(supabaseUrl, publicKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: authData, error: authErr } = await authClient.auth.signInWithPassword({
      email: emailToSignIn.toLowerCase(),
      password
    });

    if (authErr || !authData?.session?.access_token || !authData?.user) {
      try {
        await supabaseAdmin.from('audit_logs').insert({
          admin_user_id: profile?.id || null,
          action: 'LOGIN_FAILED',
          entity_name: 'Auth',
          entity_id: profile?.id || null,
          details: `Failed sign-in attempt for ${emailToSignIn.toLowerCase()}`
        });
      } catch {
        // Ignore audit insert failure
      }
      const errMsg = String(authErr?.message || '').toLowerCase();
      if (errMsg.includes('confirm')) {
        return res.status(403).json({ message: 'Please confirm your real email address via the verification link before signing in.' });
      }
      return res.status(401).json({ message: 'Invalid email / Unique ID or password.' });
    }

    if (!authData.user.email_confirmed_at) {
      return res.status(403).json({ message: 'Your email address is not verified yet. Please confirm it before signing in.' });
    }

    try {
      await supabaseAdmin.from('audit_logs').insert({
        admin_user_id: profile?.id || null,
        action: 'USER_LOGIN',
        entity_name: 'Auth',
        entity_id: profile?.id || null,
        details: `Signed in (${profile?.role?.name || 'DONOR'})`
      });
    } catch {
      // Ignore audit insert failure
    }

    const meta = authData.user.user_metadata || {};
    return res.status(200).json({
      id: profile?.id || authData.user.id,
      supabaseAuthId: profile?.supabase_auth_id || authData.user.id,
      uniqueId: profile?.unique_id || '',
      fullName: profile?.full_name || meta.full_name || authData.user.email?.split('@')[0] || 'Supporter',
      email: profile?.email || authData.user.email || emailToSignIn.toLowerCase(),
      phone: profile?.phone || meta.phone || '',
      role: profile?.role?.name || (meta.role === 'ASSISTANCE_APPLICANT' ? 'ASSISTANCE_APPLICANT' : 'DONOR'),
      permissions: Array.isArray(profile?.permissions) ? profile.permissions : [],
      active: profile ? profile.active !== false : true,
      token: authData.session.access_token,
      refreshToken: authData.session.refresh_token
    });
  } catch (err) {
    return sendError(res, err);
  }
}
