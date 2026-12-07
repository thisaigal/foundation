export function generateRandomHex(bytes = 16) {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint8Array(bytes);
    window.crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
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
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(cleanPassword),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derivedBits = await window.crypto.subtle.deriveBits(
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
  return hashSecret(cleanPassword, cleanSalt);
}

export async function verifyPassword(password, salt, storedHash) {
  const hashStr = String(storedHash || '');
  if (hashStr.startsWith('pbkdf2_sha256$')) {
    const computed = await hashPassword(password, salt);
    return constantTimeEqual(computed, hashStr);
  }
  const legacy = await hashSecret(password, salt);
  return constantTimeEqual(legacy, hashStr);
}

export async function hashSecret(secret, salt = '') {
  const payload = `${salt}:${secret}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(payload);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fb-${(hash >>> 0).toString(16)}`;
}

export async function verifySecret(secret, salt, expectedHash) {
  const computed = await hashSecret(secret, salt);
  return constantTimeEqual(computed, expectedHash);
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function validatePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function validatePasswordStrength(password) {
  const value = String(password || '');
  if (value.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return 'Password must include at least one letter and one number.';
  }
  return '';
}

export function isSafeInternalRedirect(path) {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');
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
  return generateRandomHex(3).toUpperCase();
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
