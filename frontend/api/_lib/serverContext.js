import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export function getSupabaseAdmin() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) {
    const err = new Error('Supabase server credentials (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) are not configured.');
    err.statusCode = 503;
    throw err;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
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

export function sendError(res, err, fallbackStatus = 500) {
  const status = err?.statusCode || fallbackStatus;
  res.status(status).json({
    error: status >= 500 ? 'Server Error' : 'Bad Request',
    message: err?.message || 'Unexpected server error.'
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
    }
  } catch {
    return null;
  }
  return null;
}

export function generateGuestUniqueId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TC-GST-${year}-${suffix}`;
}
