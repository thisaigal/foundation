import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import { createClient } from '@supabase/supabase-js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const DISPOSABLE_OR_FAKE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'throwawaymail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'maildrop.cc',
  'fakeinbox.com',
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'localhost',
  'invalid',
  'fake.com'
]);

const TYPO_DOMAINS = new Map([
  ['gamil.com', 'gmail.com'],
  ['gmial.com', 'gmail.com'],
  ['gnail.com', 'gmail.com'],
  ['gmaill.com', 'gmail.com'],
  ['yaho.com', 'yahoo.com'],
  ['yahooo.com', 'yahoo.com'],
  ['hotmal.com', 'hotmail.com'],
  ['hotmai.com', 'hotmail.com'],
  ['outlok.com', 'outlook.com']
]);

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error('DNS lookup timed out'), { code: 'ETIMEOUT' })), ms))
  ]);
}

const DNS_MX_CACHE = new Map();
const MAX_DNS_MX_CACHE = 1000;
const DNS_MX_TTL_MS = 10 * 60 * 1000;

function getCachedDomainValid(domain) {
  const entry = DNS_MX_CACHE.get(domain);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    DNS_MX_CACHE.delete(domain);
    return false;
  }
  return entry.valid === true;
}

function setCachedDomainValid(domain) {
  if (DNS_MX_CACHE.size >= MAX_DNS_MX_CACHE) {
    const oldestKey = DNS_MX_CACHE.keys().next().value;
    if (oldestKey) DNS_MX_CACHE.delete(oldestKey);
  }
  DNS_MX_CACHE.set(domain, { valid: true, expiresAt: Date.now() + DNS_MX_TTL_MS });
}

export function validateMandatoryPhone(phone) {
  const clean = String(phone || '').trim();
  const digits = clean.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15 || /^(\d)\1{7,}$/.test(digits)) {
    const err = new Error('A valid 10–15 digit phone number is mandatory.');
    err.statusCode = 400;
    throw err;
  }
  return clean;
}

export async function verifyRealEmailAddress(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || clean.length > 254 || !EMAIL_RE.test(clean)) {
    const err = new Error('Please enter a valid active email address.');
    err.statusCode = 400;
    throw err;
  }
  const [localPart, domain] = clean.split('@');
  if (
    !localPart
    || !domain
    || localPart.length > 64
    || localPart.startsWith('.')
    || localPart.endsWith('.')
    || localPart.includes('..')
    || domain.includes('..')
  ) {
    const err = new Error('Please enter a valid active email address.');
    err.statusCode = 400;
    throw err;
  }
  if (TYPO_DOMAINS.has(domain)) {
    const err = new Error(`That email domain looks mistyped (${domain}). Did you mean @${TYPO_DOMAINS.get(domain)}?`);
    err.statusCode = 400;
    throw err;
  }
  if (DISPOSABLE_OR_FAKE_DOMAINS.has(domain)) {
    const err = new Error('Disposable, placeholder, or non-existent email domains are not allowed.');
    err.statusCode = 400;
    throw err;
  }
  const dotCount = (localPart.match(/\./g) || []).length;
  if ((domain === 'gmail.com' || domain === 'googlemail.com') && dotCount >= 4) {
    const err = new Error('Please use a valid permanent email address.');
    err.statusCode = 400;
    throw err;
  }
  if (dotCount >= 6) {
    const err = new Error('Please use a valid permanent email address.');
    err.statusCode = 400;
    throw err;
  }

  const TRUSTED_MX_PROVIDERS = new Set([
    'gmail.com',
    'googlemail.com',
    'outlook.com',
    'hotmail.com',
    'live.com',
    'msn.com',
    'yahoo.com',
    'ymail.com',
    'icloud.com',
    'me.com',
    'proton.me',
    'protonmail.com',
    'zoho.com',
    'rediffmail.com',
    'aol.com'
  ]);
  if (TRUSTED_MX_PROVIDERS.has(domain)) {
    return clean;
  }

  if (getCachedDomainValid(domain)) {
    return clean;
  }

  try {
    const mxRecords = await withTimeout(dns.resolveMx(domain), 1800);
    const hasValidMx = Array.isArray(mxRecords)
      && mxRecords.some((r) => r?.exchange && r.exchange.trim() !== '' && r.exchange.trim() !== '.');
    if (!hasValidMx) {
      const err = new Error(`The email domain "${domain}" cannot receive mail. Please enter a real email address.`);
      err.statusCode = 400;
      throw err;
    }
    setCachedDomainValid(domain);
    return clean;
  } catch (dnsErr) {
    if (dnsErr?.statusCode === 400) throw dnsErr;
    const code = String(dnsErr?.code || '');
    if (code === 'ENOTFOUND' || code === 'NXDOMAIN') {
      const err = new Error(`The email domain "${domain}" does not exist. Please enter a real active email address.`);
      err.statusCode = 400;
      throw err;
    }
    if (code === 'ENODATA' || code === 'ENODOMAIN' || code === 'EREFUSED') {
      // RFC 5321 allows A/AAAA fallback only when domain itself resolves, never Null MX
      try {
        const aRecords = await withTimeout(dns.resolve4(domain), 1200);
        if (Array.isArray(aRecords) && aRecords.length > 0) {
          setCachedDomainValid(domain);
          return clean;
        }
      } catch {
        try {
          const aaaaRecords = await withTimeout(dns.resolve6(domain), 1200);
          if (Array.isArray(aaaaRecords) && aaaaRecords.length > 0) {
            setCachedDomainValid(domain);
            return clean;
          }
        } catch {
          // fall through to reject
        }
      }
      const err = new Error(`The email domain "${domain}" does not exist or cannot receive mail.`);
      err.statusCode = 400;
      throw err;
    }
    // Transient resolver timeout: fail closed unless domain uses established major mail providers
    const trustedProviders = new Set(['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'yahoo.com', 'icloud.com', 'proton.me', 'protonmail.com', 'zoho.com']);
    if (!trustedProviders.has(domain)) {
      const err = new Error(`Could not verify email domain "${domain}". Please check your email address and try again.`);
      err.statusCode = 400;
      throw err;
    }
    return clean;
  }
}

let cachedSupabaseAdmin = null;
let cachedSupabaseAdminKey = '';
let cachedSupabaseAuthClient = null;
let cachedSupabaseAuthKey = '';

export function getSupabaseAdmin() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) {
    const err = new Error('Supabase server credentials (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) are not configured.');
    err.statusCode = 503;
    throw err;
  }
  const cacheKey = `${url}|${serviceKey}`;
  if (!cachedSupabaseAdmin || cachedSupabaseAdminKey !== cacheKey) {
    cachedSupabaseAdmin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    cachedSupabaseAdminKey = cacheKey;
  }
  return cachedSupabaseAdmin;
}

export function getSupabaseAuthClient() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const publicKey = (
    process.env.SUPABASE_ANON_KEY
    || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
    || process.env.VITE_SUPABASE_ANON_KEY
    || ''
  ).trim();
  if (!url || !publicKey) {
    const err = new Error('Supabase authentication is not configured.');
    err.statusCode = 503;
    throw err;
  }
  const cacheKey = `${url}|${publicKey}`;
  if (!cachedSupabaseAuthClient || cachedSupabaseAuthKey !== cacheKey) {
    cachedSupabaseAuthClient = createClient(url, publicKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    cachedSupabaseAuthKey = cacheKey;
  }
  return cachedSupabaseAuthClient;
}

export function getRazorpayCredentials() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) {
    const err = new Error('Razorpay API credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server.');
    err.statusCode = 503;
    throw err;
  }
  return { keyId, keySecret };
}

export async function callRazorpay(path, { method = 'GET', body = null } = {}) {
  const { keyId, keySecret } = getRazorpayCredentials();
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  let response;
  try {
    response = await fetch(`https://api.razorpay.com/v1${path}`, {
      method,
      headers: {
        Authorization: `Basic ${auth}`,
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    const err = new Error('The payment provider could not be reached. Please try again later.');
    err.statusCode = 502;
    throw err;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(
      data?.error?.description
      || 'Razorpay rejected the payment request. Check that the backend key ID and secret belong to the same account and mode.'
    );
    err.statusCode = 502;
    throw err;
  }

  return data;
}

export function hmacSha256Hex(data, secret) {
  return crypto.createHmac('sha256', String(secret || '')).update(String(data || '')).digest('hex');
}

export function constantTimeEqualHex(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a).trim(), 'utf8');
  const bufB = Buffer.from(String(b).trim(), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function readRawBody(req) {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  const raw = await readRawBody(req);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Invalid JSON request body.');
    err.statusCode = 400;
    throw err;
  }
}

const RATE_BUCKETS = new Map();
const MAX_RATE_BUCKETS = 5000;

export function getClientIp(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const realIp = String(req.headers['x-real-ip'] || '').trim();
  return forwarded || realIp || req.socket?.remoteAddress || 'unknown';
}

export function enforceRateLimit(req, { keyPrefix = 'api', max = 20, windowMs = 60_000 } = {}) {
  const now = Date.now();
  if (RATE_BUCKETS.size >= MAX_RATE_BUCKETS) {
    for (const [k, entry] of RATE_BUCKETS.entries()) {
      if (now >= entry.expiresAt) RATE_BUCKETS.delete(k);
    }
  }
  const key = `${keyPrefix}:${getClientIp(req)}`;
  const existing = RATE_BUCKETS.get(key);
  if (!existing || now >= existing.expiresAt) {
    RATE_BUCKETS.set(key, { start: now, expiresAt: now + windowMs, count: 1 });
    return;
  }
  existing.count += 1;
  if (existing.count > max) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
    const waitText = retryAfterSec <= 90
      ? 'wait a minute'
      : `wait ${Math.ceil(retryAfterSec / 60)} minutes`;
    const err = new Error(`Too many requests. Please ${waitText} and try again.`);
    err.statusCode = 429;
    err.retryAfterSeconds = retryAfterSec;
    throw err;
  }
}

function getCheckoutSigningSecret() {
  return (
    process.env.CHECKOUT_TOKEN_SECRET
    || process.env.JWT_SECRET
    || process.env.RAZORPAY_KEY_SECRET
    || process.env.SUPABASE_SERVICE_ROLE_KEY
    || ''
  ).trim();
}

export function createCheckoutToken(donationId, ttlMs = 2 * 60 * 60 * 1000) {
  const secret = getCheckoutSigningSecret();
  if (!secret) return '';
  const exp = Date.now() + ttlMs;
  const payload = `${Number(donationId)}.${exp}`;
  const sig = hmacSha256Hex(payload, secret);
  return `${payload}.${sig}`;
}

export function verifyCheckoutToken(donationId, token) {
  const secret = getCheckoutSigningSecret();
  if (!secret || !token) return false;
  const parts = String(token).trim().split('.');
  if (parts.length !== 3) return false;
  const [rawId, rawExp, sig] = parts;
  if (Number(rawId) !== Number(donationId)) return false;
  const exp = Number(rawExp);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = hmacSha256Hex(`${rawId}.${rawExp}`, secret);
  return constantTimeEqualHex(expected, sig);
}

export function sendError(res, err, fallbackStatus = 500) {
  const status = err?.statusCode || fallbackStatus;
  if (status === 429 && err?.retryAfterSeconds) {
    res.setHeader('Retry-After', String(err.retryAfterSeconds));
  }
  res.status(status).json({
    error: status >= 500 ? 'Server Error' : 'Bad Request',
    message: status >= 500 ? 'An unexpected server error occurred. Please try again shortly.' : (err?.message || 'Request failed.')
  });
}

export async function resolveAuthenticatedDbUser(req, supabaseAdmin) {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) return null;
    const authUser = data.user;
    const byAuthId = await supabaseAdmin
      .from('users')
      .select('id, unique_id, email, full_name')
      .eq('supabase_auth_id', authUser.id)
      .maybeSingle();
    if (byAuthId.data) return byAuthId.data;

    if (authUser.email) {
      const byEmail = await supabaseAdmin
        .from('users')
        .select('id, unique_id, email, full_name')
        .ilike('email', authUser.email)
        .maybeSingle();
      if (byEmail.data) return byEmail.data;

      return {
        id: null,
        unique_id: null,
        email: authUser.email,
        full_name: authUser.user_metadata?.full_name || ''
      };
    }
  } catch {
    return null;
  }
  return null;
}

export async function deleteSupabaseAuthUsersByIdentity(supabaseAdmin, { supabaseAuthId = null, email = '' } = {}) {
  const targetEmail = String(email || '').trim().toLowerCase();
  const idsToDelete = new Set();
  if (supabaseAuthId) idsToDelete.add(String(supabaseAuthId));

  if (targetEmail) {
    let page = 1;
    const perPage = 200;
    while (page <= 10) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
      if (error || !Array.isArray(data?.users) || data.users.length === 0) break;
      for (const authUser of data.users) {
        if (String(authUser?.email || '').trim().toLowerCase() === targetEmail && authUser?.id) {
          idsToDelete.add(String(authUser.id));
        }
      }
      if (data.users.length < perPage) break;
      page += 1;
    }
  }

  for (const authId of idsToDelete) {
    const { error } = await supabaseAdmin.auth.admin.deleteUser(authId);
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (error.status !== 404 && !msg.includes('not found')) {
        throw new Error(`Could not remove authentication record: ${error.message}`);
      }
    }
  }
  return Array.from(idsToDelete);
}

export function generateGuestUniqueId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TC-GST-${year}-${suffix}`;
}

export async function requireAuthorizedAdmin(req, supabaseAdmin, {
  superAdminOnly = false,
  requiredPermission = null,
  allowedRoles = []
} = {}) {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    const err = new Error('Authentication required.');
    err.statusCode = 401;
    throw err;
  }
  const token = authHeader.slice(7).trim();
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) {
    const err = new Error('Session expired or invalid. Please sign in again.');
    err.statusCode = 401;
    throw err;
  }

  const authUser = data.user;
  let profileRes = await supabaseAdmin
    .from('users')
    .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, role:roles(name)')
    .eq('supabase_auth_id', authUser.id)
    .maybeSingle();

  if (!profileRes.data && authUser.email) {
    profileRes = await supabaseAdmin
      .from('users')
      .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, role:roles(name)')
      .ilike('email', authUser.email)
      .maybeSingle();
  }

  const profile = profileRes.data;
  const roleName = profile?.role?.name || '';
  if (!profile || profile.active === false) {
    const err = new Error('Active administrator account required.');
    err.statusCode = 403;
    throw err;
  }

  const perms = String(profile.permissions || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const isSuperAdmin = roleName === 'SUPER_ADMIN';
  const hasAccess = isSuperAdmin
    || (!superAdminOnly && (
      (requiredPermission && perms.includes(requiredPermission))
      || allowedRoles.includes(roleName)
    ));

  if (!hasAccess) {
    const err = new Error('You do not have permission for this administrative action.');
    err.statusCode = 403;
    throw err;
  }

  return { ...profile, roleName, permissionsList: perms };
}
