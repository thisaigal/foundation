export const ROLES = {
  PUBLIC_VISITOR: 'PUBLIC_VISITOR',
  DONOR: 'DONOR',
  ASSISTANCE_APPLICANT: 'ASSISTANCE_APPLICANT',
  TRUST_STAFF: 'TRUST_STAFF',
  SUPER_ADMIN: 'SUPER_ADMIN'
};

export const ROLE_LABELS = {
  PUBLIC_VISITOR: 'Public Visitor',
  DONOR: 'Donor',
  ASSISTANCE_APPLICANT: 'Assistance Applicant',
  TRUST_STAFF: 'Trust Staff',
  SUPER_ADMIN: 'Super Admin',
  CONTENT_ADMIN: 'Trust Staff (Content)',
  DONATION_MANAGER: 'Trust Staff (Donations)',
  VOLUNTEER_MANAGER: 'Trust Staff (Volunteers)',
  PARTNERSHIP_MANAGER: 'Trust Staff (Partnerships)'
};

export const STAFF_PERMISSIONS = [
  { key: 'HELP_REQUESTS', label: 'Help Requests', description: 'Verify, publish, and update public help requests.' },
  { key: 'ASSISTANCE_INTAKE', label: 'Assistance Intake', description: 'Review direct assistance applications.' },
  { key: 'SUPPORTERS', label: 'Supporters', description: 'View supporter directory.' },
  { key: 'CONTRIBUTIONS', label: 'Contributions', description: 'Review willingness-to-help pledges.' },
  { key: 'DONATIONS', label: 'Donation Management', description: 'Audit and verify donation transactions.' },
  { key: 'CAMPAIGNS', label: 'Campaign Management', description: 'Manage fundraising campaigns.' },
  { key: 'PROGRAMMES', label: 'Programme Management', description: 'Manage core humanitarian programmes.' },
  { key: 'INSTITUTIONS', label: 'Institution Management', description: 'Manage specialised trust institutions.' },
  { key: 'VOLUNTEERS', label: 'Volunteer Management', description: 'Review and approve volunteer applications.' },
  { key: 'PARTNERSHIPS', label: 'Partnership Management', description: 'Review CSR and institutional enquiries.' },
  { key: 'CONTENT', label: 'Website Content & Media', description: 'Manage banner posters, news, gallery, impact, and stories.' },
  { key: 'ENQUIRIES', label: 'Contact & Subscribers', description: 'Manage contact messages and newsletter subscribers.' },
  { key: 'REPORTS', label: 'Reports & Analytics', description: 'View platform summaries and operational reports.' }
];

export const SUPER_ADMIN_ONLY_PERMISSIONS = ['USER_MANAGEMENT', 'AUDIT_LOGS', 'SETTINGS'];

const LEGACY_ROLE_PERMISSIONS = {
  CONTENT_ADMIN: ['CONTENT', 'PROGRAMMES', 'INSTITUTIONS', 'CAMPAIGNS'],
  DONATION_MANAGER: ['DONATIONS', 'CAMPAIGNS', 'SUPPORTERS', 'CONTRIBUTIONS', 'REPORTS'],
  VOLUNTEER_MANAGER: ['VOLUNTEERS', 'HELP_REQUESTS'],
  PARTNERSHIP_MANAGER: ['PARTNERSHIPS', 'ENQUIRIES']
};

export function isAdminConsoleRole(role) {
  return [
    ROLES.SUPER_ADMIN,
    ROLES.TRUST_STAFF,
    'CONTENT_ADMIN',
    'DONATION_MANAGER',
    'VOLUNTEER_MANAGER',
    'PARTNERSHIP_MANAGER'
  ].includes(role);
}

export function getEffectivePermissions(user) {
  if (!user) return [];
  if (user.role === ROLES.SUPER_ADMIN) {
    return [...STAFF_PERMISSIONS.map((p) => p.key), ...SUPER_ADMIN_ONLY_PERMISSIONS];
  }
  if (user.role === ROLES.TRUST_STAFF) {
    return (user.permissions || []).filter((perm) => !SUPER_ADMIN_ONLY_PERMISSIONS.includes(perm));
  }
  if (LEGACY_ROLE_PERMISSIONS[user.role]) {
    return LEGACY_ROLE_PERMISSIONS[user.role];
  }
  return [];
}

export function hasPermission(user, permission) {
  if (!user) return false;
  if (!permission) return isAdminConsoleRole(user.role);
  if (user.role === ROLES.SUPER_ADMIN) return true;
  if (SUPER_ADMIN_ONLY_PERMISSIONS.includes(permission)) return false;
  return getEffectivePermissions(user).includes(permission);
}

export function getDefaultDashboardForRole(role) {
  if (isAdminConsoleRole(role)) return '/admin';
  if (role === ROLES.DONOR) return '/donor/dashboard';
  if (role === ROLES.ASSISTANCE_APPLICANT) return '/applicant/dashboard';
  return '/';
}

export function sanitizeUserForSession(user) {
  if (!user) return null;
  const { passwordHash, passwordSalt, resetTokenHash, resetTokenExpiresAt, ...safe } = user;
  return safe;
}
