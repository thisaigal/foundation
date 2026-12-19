export function generateRandomHex(bytes = 16) {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint8Array(bytes);
    window.crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const arr = new Uint8Array(bytes);
    globalThis.crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  throw new Error('Cryptographically secure random generator is unavailable in this environment.');
}

export function constantTimeEqual(a, b) {
  const strA = String(a || '');
  const strB = String(b || '');
  if (strA.length !== strB.length) return false;
  let diff = 0;
  for (let i = 0; i < strA.length; i += 1) {
    diff |= strA.charCodeAt(i) ^ strB.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPassword(password, salt) {
  const cleanSalt = String(salt || '');
  const cleanPassword = String(password || '');
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is required for password hashing.');
  }
  const enc = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    enc.encode(cleanPassword),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(cleanSalt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  const hex = Array.from(new Uint8Array(derivedBits), (b) => b.toString(16).padStart(2, '0')).join('');
  return `pbkdf2_sha256$100000$${hex}`;
}

export async function verifyPassword(password, salt, storedHash) {
  const hashStr = String(storedHash || '');
  if (hashStr.startsWith('pbkdf2_sha256$')) {
    const computed = await hashPassword(password, salt);
    return constantTimeEqual(computed, hashStr);
  }
  return false;
}

export async function hashSecret(secret, salt = '') {
  const payload = `${salt}:${secret}`;
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is required for secret hashing.');
  }
  const data = new TextEncoder().encode(payload);
  const digest = await subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifySecret(secret, salt, expectedHash) {
  const computed = await hashSecret(secret, salt);
  return constantTimeEqual(computed, expectedHash);
}

const DISPOSABLE_EMAIL_DOMAINS = new Set([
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
  'invalid',
  'localhost'
]);

const TYPO_EMAIL_DOMAINS = new Map([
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

export function validateEmailReason(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || clean.length > 254 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(clean)) {
    return 'Please enter a valid active email address.';
  }
  const [localPart, domain] = clean.split('@');
  if (!localPart || !domain || localPart.length > 64 || localPart.startsWith('.') || localPart.endsWith('.') || localPart.includes('..') || domain.includes('..')) {
    return 'Please enter a valid active email address.';
  }
  if (TYPO_EMAIL_DOMAINS.has(domain)) {
    return `That email domain looks mistyped (${domain}). Did you mean @${TYPO_EMAIL_DOMAINS.get(domain)}?`;
  }
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return 'Disposable, placeholder, or non-existent email domains are not allowed. Please enter your real email address.';
  }
  return '';
}

export function validateEmail(email) {
  return validateEmailReason(email) === '';
}

export function validatePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return false;
  return !/^(\d)\1{7,}$/.test(digits);
}

export function validatePasswordStrength(password) {
  const value = String(password || '');
  if (value.length < 8 || value.length > 128) return 'Password must be between 8 and 128 characters long.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return 'Password must include at least one letter and one number.';
  }
  return '';
}

export function isSafeInternalRedirect(path) {
  if (typeof path !== 'string') return false;
  const trimmed = path.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (trimmed.includes('\\') || /[\u0000-\u001f\u007f]/.test(trimmed)) return false;
  return !/^\/[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
}

export function sanitizeImageUrl(url, fallback = '/images/thisaigal/thisaigal_community_outreach2.jpeg') {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed;
  }
  if (/^https:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (import.meta.env?.DEV && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function sanitizeNavigationLink(url, fallback = '/donate') {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (isSafeInternalRedirect(trimmed)) return trimmed;
  if (/^https:\/\//i.test(trimmed) && !/[\u0000-\u001f\u007f]/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function generateReferenceNumber(prefix = 'TC-REQ') {
  const year = new Date().getFullYear();
  const suffix = generateRandomHex(3).toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}

export function generateUniqueMemberId(role) {
  const prefixMap = {
    DONOR: 'TC-DNR',
    ASSISTANCE_APPLICANT: 'TC-APP',
    TRUST_STAFF: 'TC-STF',
    SUPER_ADMIN: 'TC-ADM',
    GUEST_DONOR: 'TC-GST'
  };
  return generateReferenceNumber(prefixMap[role] || 'TC-USR');
}

export function generateVerificationCode() {
  return generateRandomHex(6).toUpperCase();
}

export function maskEmail(email) {
  const raw = String(email || '').trim();
  const [local, domain] = raw.split('@');
  if (!domain) return '***';
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export function maskPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}
