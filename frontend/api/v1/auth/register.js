import {
  deleteSupabaseAuthUsersByIdentity,
  enforceRateLimit,
  getSupabaseAdmin,
  getSupabaseAuthClient,
  readJsonBody,
  sendError,
  validateMandatoryPhone,
  verifyRealEmailAddress
} from '../../_lib/serverContext.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'guerrillamail.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'throwawaymail.com',
  'sharklasers.com'
]);

function isSuspiciousBotName(name) {
  const clean = String(name || '').trim();
  if (clean.length < 2 || clean.length > 80) return true;
  if (!/^[A-Za-z][A-Za-z\s.'-]{1,79}$/.test(clean)) return true;
  // Detect spaceless high-entropy strings like "ofhRiLFPNhObSqVnDDqbX"
  if (!clean.includes(' ') && clean.length >= 12) {
    const caseTransitions = (clean.match(/[a-z][A-Z]/g) || []).length;
    if (caseTransitions >= 3) return true;
    if (/[bcdfghjklmnpqrstvwxyz]{6,}/i.test(clean)) return true;
  }
  return false;
}

function isSuspiciousEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(clean)) return true;
  const [localPart, domain] = clean.split('@');
  if (!localPart || !domain || localPart.length > 64) return true;
  if (DISPOSABLE_DOMAINS.has(domain)) return true;
  // Block multi-dot bot aliases such as "j.kjgar.torre.s.bl.ak.e@gmail.com"
  const dotCount = (localPart.match(/\./g) || []).length;
  if (domain === 'gmail.com' && dotCount >= 4) return true;
  if (dotCount >= 6) return true;
  return false;
}

function getPublicFrontendOrigin(req) {
  const candidates = [
    req.headers.origin,
    process.env.PUBLIC_SITE_URL,
    process.env.FRONTEND_URL,
    'https://www.thisaigal.org'
  ];
  for (const candidate of candidates) {
    const clean = String(candidate || '').trim().replace(/\/+$/, '');
    if (!clean) continue;
    try {
      const parsed = new URL(clean);
      if (parsed.hostname.endsWith('.vercel.app')) continue;
      if (parsed.hostname === 'thisaigal.org' || parsed.hostname === 'www.thisaigal.org' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // Ignore malformed candidate
    }
  }
  return 'https://www.thisaigal.org';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    enforceRateLimit(req, { keyPrefix: 'register-burst', max: 30, windowMs: 60 * 1000 });
    const body = await readJsonBody(req);

    // Silent honeypot trap for automated bot signups
    if (String(body.website || '').trim() || String(body.company || '').trim()) {
      return res.status(400).json({ message: 'Registration blocked by automated spam protection.' });
    }

    const startedAt = Number(body.formStartedAt || 0);
    if (startedAt > 0 && Date.now() - startedAt < 1200) {
      return res.status(400).json({ message: 'Please review your registration details before submitting.' });
    }

    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    const requestedRole = String(body.role || 'DONOR').trim().toUpperCase();
    const safeRole = requestedRole === 'ASSISTANCE_APPLICANT' ? 'ASSISTANCE_APPLICANT' : 'DONOR';

    if (isSuspiciousBotName(fullName)) {
      return res.status(400).json({ message: 'Please enter a valid human full name (letters and spaces only).' });
    }
    if (isSuspiciousEmail(email)) {
      return res.status(400).json({ message: 'Please use a valid permanent email address.' });
    }
    const verifiedPhone = validateMandatoryPhone(phone);
    if (password.length < 8 || password.length > 128 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({ message: 'Password must be 8–128 characters with at least one letter and one number.' });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const authClient = getSupabaseAuthClient();

    const [verifiedEmail, existing] = await Promise.all([
      verifyRealEmailAddress(email),
      supabaseAdmin.from('users').select('id').ilike('email', email).maybeSingle()
    ]);

    if (existing.data) {
      return res.status(409).json({ message: 'An account with this email already exists. Please sign in instead.' });
    }

    enforceRateLimit(req, { keyPrefix: `register-email:${verifiedEmail}`, max: 3, windowMs: 2 * 60 * 1000 });

    const origin = getPublicFrontendOrigin(req);
    const signUpOptions = {
      emailRedirectTo: `${origin}/login?confirmed=1`,
      data: {
        full_name: fullName,
        phone: verifiedPhone,
        role: safeRole
      }
    };

    let { data, error } = await authClient.auth.signUp({
      email: verifiedEmail,
      password,
      options: signUpOptions
    });

    // If a previously admin-deleted user left an orphaned auth.users entry, clear it once and retry signUp
    if (error && /already|registered/i.test(String(error.message || ''))) {
      await deleteSupabaseAuthUsersByIdentity(supabaseAdmin, { email: verifiedEmail });
      const retry = await authClient.auth.signUp({
        email: verifiedEmail,
        password,
        options: signUpOptions
      });
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      const msg = String(error.message || 'Unable to register account.');
      const lower = msg.toLowerCase();
      if (error.status === 429 || error.code === 'over_email_send_rate_limit' || /rate limit|too many|security purposes/i.test(lower)) {
        return res.status(429).json({
          message: 'Verification email delivery is temporarily busy. Please wait 1–2 minutes and try again, or donate as a Guest Donor.'
        });
      }
      return res.status(lower.includes('already') || lower.includes('registered') ? 409 : 400).json({ message: msg });
    }

    try {
      await supabaseAdmin.from('audit_logs').insert({
        admin_user_id: null,
        action: 'USER_REGISTERED',
        entity_name: 'User',
        entity_id: null,
        details: `Public ${safeRole} signup for ${verifiedEmail}`
      });
    } catch {
      // Never block signup on secondary audit log insert
    }

    if (data?.session?.access_token && data?.user) {
      const { data: profile } = await supabaseAdmin
        .from('users')
        .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, role:roles(name)')
        .eq('supabase_auth_id', data.user.id)
        .maybeSingle();

      return res.status(200).json({
        id: profile?.id || data.user.id,
        supabaseAuthId: data.user.id,
        uniqueId: profile?.unique_id || '',
        fullName: profile?.full_name || fullName,
        email: verifiedEmail,
        phone: profile?.phone || verifiedPhone,
        role: profile?.role?.name || safeRole,
        permissions: [],
        active: profile ? profile.active !== false : true,
        token: data.session.access_token,
        refreshToken: data.session.refresh_token
      });
    }

    return res.status(200).json({
      requiresEmailConfirmation: true,
      email: verifiedEmail,
      fullName,
      role: safeRole,
      message: `Confirmation email sent to ${verifiedEmail}. Please check your inbox (and spam folder), verify your email link, and then sign in.`
    });
  } catch (err) {
    return sendError(res, err);
  }
}
