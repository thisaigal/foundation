import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { authService } from '../services/authService';
import { donationService } from '../services/donationService';
import { supabaseDataService } from '../services/supabaseDataService';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { PROGRAMMES, INSTITUTIONS, CAMPAIGNS, NEWS_ITEMS, IMPACT_STATS, SUCCESS_STORIES, CHILDREN_PHOTOS, BANNER_POSTERS, URGENT_DONATION_REQUIREMENTS, DEFAULT_VISION_MISSION, DEFAULT_PARTNER_NETWORK, DEFAULT_ANNUAL_REPORTS, DEFAULT_POLICIES } from '../data/platformData';
import { HELP_REQUESTS, ACTIVITIES } from '../data/helpData';
import {
  ROLES,
  getEffectivePermissions,
  isAdminConsoleRole,
  sanitizeUserForSession
} from '../utils/rbac';
import {
  constantTimeEqual,
  generateRandomHex,
  generateReferenceNumber,
  generateUniqueMemberId,
  generateVerificationCode,
  hashPassword,
  hashSecret,
  maskEmail,
  maskPhone,
  validatePhone,
  verifyPassword,
  verifySecret
} from '../utils/security';

const AuthContext = createContext(null);
const ENABLE_LOCAL_DEMO = Boolean(import.meta.env.DEV && import.meta.env.VITE_ENABLE_LOCAL_DEMO === 'true');

const persisted = (key, fallback) => {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(`ngo_${key}`);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (Array.isArray(fallback) && fallback.length > 0 && Array.isArray(parsed) && parsed.length === 0) {
        return fallback;
      }
      return parsed;
    } catch {
      return fallback;
    }
  });
  const update = (next) => setValue((current) => {
    const resolved = typeof next === 'function' ? next(current) : next;
    localStorage.setItem(`ngo_${key}`, JSON.stringify(resolved));
    return resolved;
  });
  return [value, update];
};

const SEEDED_DONATIONS = [
  {
    id: 'DON-80G-1001',
    donorUserId: 'usr-donor-1',
    donorUniqueId: 'TC-DNR-2026-1001',
    donorName: 'Kavitha Ramanathan',
    donorEmail: 'donor@ngoplatform.org',
    donorPhone: '9876501234',
    amount: 2500,
    frequency: 'ONE_TIME',
    purpose: 'Monsoon Shelter Repair & Emergency Relief Drive',
    campaignId: 1,
    programmeId: null,
    anonymousPublic: false,
    isGuest: false,
    status: 'SUCCESS',
    gatewayOrderId: 'ORD-TC-1001',
    gatewayPaymentId: 'PAY-GW-1001',
    receiptNumber: '80G-2026-1001',
    verifiedAt: '2026-11-22T10:15:00Z',
    createdAt: '2026-11-22'
  }
];

// Seeded plaintext credentials are never embedded in client bundles.

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getCurrentUser());
  const [passwordRecoveryActive, setPasswordRecoveryActive] = useState(false);
  const [users, setUsers] = persisted('users_v2', []);
  const [resetTokens, setResetTokens] = persisted('reset_tokens', []);
  const [auditLogs, setAuditLogs] = persisted('audit_logs', [
    {
      id: 'audit-init-1',
      timestamp: '2026-11-01T09:00:00Z',
      actorEmail: 'system@ngoplatform.org',
      actorRole: 'SYSTEM',
      action: 'RBAC_INITIALIZED',
      entityName: 'SecurityPolicy',
      details: 'Initialized 5-tier role-based access control and gateway signature policy.'
    }
  ]);

  const [programmes, setProgrammes] = persisted('programmes', PROGRAMMES);
  const [institutions, setInstitutions] = persisted('institutions', INSTITUTIONS);
  const [campaigns, setCampaigns] = persisted('campaigns_v2', CAMPAIGNS);
  const [news, setNews] = persisted('news', NEWS_ITEMS);
  const [impactStats, setImpactStats] = useState(IMPACT_STATS);
  const [stories, setStories] = useState(SUCCESS_STORIES);
  const [childrenPhotos, setChildrenPhotos] = persisted('childrenPhotos', CHILDREN_PHOTOS);
  const [homeBanner, setHomeBanner] = persisted('homeBanner', {
    eyebrow: 'ThisaiGal Humanitarian Platform · Section 80G Trust',
    headline: 'Together, We Can Make Humanity Thrive.',
    description: 'Grassroots action, transparent support, and lasting dignity for children, families, and communities across Tamil Nadu.',
    imageUrl: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
    rotationSeconds: 3,
    autoRotate: true
  });
  const [bannerPosters, setBannerPosters] = persisted('bannerPosters', BANNER_POSTERS);
  const [urgentDonations, setUrgentDonations] = persisted('urgentDonations_v2', URGENT_DONATION_REQUIREMENTS);
  const [visionMission, setVisionMission] = persisted('visionMission_v2', DEFAULT_VISION_MISSION);
  const [partnerNetwork, setPartnerNetwork] = persisted('partnerNetwork', DEFAULT_PARTNER_NETWORK);
  const [annualReports, setAnnualReports] = persisted('annualReports_v2', DEFAULT_ANNUAL_REPORTS);
  const [policiesContent, setPoliciesContent] = persisted('policies_content_v1', DEFAULT_POLICIES);

  const [donations, setDonations] = persisted('donations_v2', SEEDED_DONATIONS);
  const [usedPaymentIds, setUsedPaymentIds] = persisted('used_payment_ids', ['PAY-GW-1001']);
  const [volunteers, setVolunteers] = useState([]);
  const [partnerships, setPartnerships] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [requests, setRequests] = useState(HELP_REQUESTS);
  const [assistanceRequests, setAssistanceRequests] = persisted('assistance_requests', []);
  const [contributions, setContributions] = persisted('contributions', []);
  const [activities, setActivities] = persisted('activities', ACTIVITIES);

  const loginAttemptsRef = useRef(new Map());
  const trackAttemptsRef = useRef(new Map());
  const gatewayOrderSecretsRef = useRef(new Map());
  const lastAdminHydratedRef = useRef(0);
  const lastDonorHydratedRef = useRef('');

  const checkRateLimit = (mapRef, key, label) => {
    const now = Date.now();
    const record = mapRef.current.get(key);
    if (record?.lockedUntil && record.lockedUntil > now) {
      const waitSec = Math.ceil((record.lockedUntil - now) / 1000);
      throw new Error(`Too many failed ${label} attempts. Please wait ${waitSec} seconds and try again.`);
    }
  };

  const registerFailedAttempt = (mapRef, key, actionName, entityName) => {
    const now = Date.now();
    const current = mapRef.current.get(key);
    const withinWindow = current && (now - current.firstAttemptAt < 120000);
    const count = withinWindow ? current.count + 1 : 1;
    const firstAttemptAt = withinWindow ? current.firstAttemptAt : now;
    const lockedUntil = count >= 8 ? now + 30000 : 0;
    mapRef.current.set(key, { count, firstAttemptAt, lockedUntil });
    if (lockedUntil) {
      recordAudit('RATE_LIMIT_LOCKOUT', entityName, `Temporarily locked ${key} after ${count} failed ${actionName} attempts.`);
    }
  };

  const clearAttempts = (mapRef, key) => {
    mapRef.current.delete(key);
  };

  const clearSupabaseAdminData = () => {
    setVolunteers([]);
    setPartnerships([]);
    setEnquiries([]);
    setSubscribers([]);
    setAssistanceRequests([]);
    setRequests((items) => items.filter((item) => (
      ['PUBLISHED', 'ASSISTANCE_IN_PROGRESS', 'PARTIALLY_FULFILLED', 'COMPLETED'].includes(item.status)
    )));
    setActivities((items) => items.filter((item) => item.published !== false));
    setProgrammes((items) => items.filter((item) => item.published !== false));
    setNews((items) => items.filter((item) => item.published !== false));
    setStories((items) => items.filter((item) => item.published !== false));
  };

  const ensureSeededUsers = async () => users;

  // Sync Supabase Auth session & hydrate public catalogue when Supabase is configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    let mounted = true;
    let publicHydrationPromise = Promise.resolve();
    let adminHydrationPromise = null;
    const hydrateAdminData = (force = false) => {
      if (adminHydrationPromise) return adminHydrationPromise;
      if (!force && Date.now() - lastAdminHydratedRef.current < 8000) return Promise.resolve();
      adminHydrationPromise = publicHydrationPromise.then(() => Promise.allSettled([
        supabaseDataService.fetchProgrammes(),
        supabaseDataService.fetchInstitutions(),
        supabaseDataService.fetchCampaigns(),
        supabaseDataService.fetchNews(),
        supabaseDataService.fetchImpactStats(),
        supabaseDataService.fetchHelpRequests(),
        supabaseDataService.fetchActivities(),
        supabaseDataService.fetchGallery(),
        supabaseDataService.fetchSuccessStories(),
        supabaseDataService.fetchVolunteers(),
        supabaseDataService.fetchPartnerships(),
        supabaseDataService.fetchContactMessages(),
        supabaseDataService.fetchSubscribers(),
        supabaseDataService.fetchAssistanceRequests(),
        supabaseDataService.fetchContributions(),
        supabaseDataService.fetchDonations()
      ])).then(async (results) => {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!mounted || !sessionData?.session) return;
        const [
          progRes, instRes, campRes, newsRes, impactRes, helpRes, actRes,
          galleryRes, storiesRes, volunteersRes, partnershipsRes, enquiriesRes,
          subscribersRes, assistanceRes, contributionsRes, donationsRes
        ] = results;
        if (progRes.status === 'fulfilled' && progRes.value?.length) setProgrammes(progRes.value);
        if (instRes.status === 'fulfilled' && instRes.value?.length) setInstitutions(instRes.value);
        if (campRes.status === 'fulfilled' && campRes.value?.length) setCampaigns(campRes.value);
        if (newsRes.status === 'fulfilled' && newsRes.value?.length) setNews(newsRes.value);
        if (impactRes.status === 'fulfilled' && impactRes.value?.length) setImpactStats(impactRes.value);
        if (helpRes.status === 'fulfilled' && helpRes.value?.length) setRequests(helpRes.value);
        if (actRes.status === 'fulfilled' && actRes.value?.length) setActivities(actRes.value);
        if (galleryRes.status === 'fulfilled' && galleryRes.value?.length) setChildrenPhotos(galleryRes.value);
        if (storiesRes.status === 'fulfilled' && storiesRes.value?.length) setStories(storiesRes.value);
        if (volunteersRes.status === 'fulfilled' && volunteersRes.value) setVolunteers(volunteersRes.value);
        if (partnershipsRes.status === 'fulfilled' && partnershipsRes.value) setPartnerships(partnershipsRes.value);
        if (enquiriesRes.status === 'fulfilled' && enquiriesRes.value) setEnquiries(enquiriesRes.value);
        if (subscribersRes.status === 'fulfilled' && subscribersRes.value) setSubscribers(subscribersRes.value);
        if (assistanceRes.status === 'fulfilled' && assistanceRes.value) setAssistanceRequests(assistanceRes.value);
        if (contributionsRes.status === 'fulfilled' && contributionsRes.value) setContributions(contributionsRes.value);
        if (donationsRes.status === 'fulfilled' && donationsRes.value?.length) setDonations(donationsRes.value);
        results.forEach((result) => {
          if (result.status === 'rejected') console.error('Supabase admin data hydration failed:', result.reason);
        });
        lastAdminHydratedRef.current = Date.now();
      }).finally(() => {
        adminHydrationPromise = null;
      });
      return adminHydrationPromise;
    };

    const hydrateDonorDonations = async (account) => {
      if (!account?.email || isAdminConsoleRole(account.role)) return;
      const key = `${account.email.toLowerCase()}`;
      if (lastDonorHydratedRef.current === key) return;
      lastDonorHydratedRef.current = key;
      try {
        const serverRows = await donationService.getMyDonations(account.email);
        if (!mounted || !Array.isArray(serverRows)) return;
        setDonations((prev) => {
          const serverById = new Map(serverRows.map((row) => [String(row.id), row]));
          const remainingLocal = prev.filter((item) => !serverById.has(String(item.id)));
          return [...serverRows, ...remainingLocal];
        });
      } catch {
        // Keep existing local state if network fails
      }
    };

    const syncSession = async () => {
      const synced = await authService.syncActiveSupabaseSession();
      if (!mounted || !synced) return;
      setUser((prev) => ({ ...prev, ...synced, permissions: getEffectivePermissions(synced) }));
      if (isAdminConsoleRole(synced.role)) {
        await hydrateAdminData();
      } else {
        await hydrateDonorDonations(synced);
      }
    };

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryActive(true);
      }
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
        if (event === 'SIGNED_IN' && session.access_token && localStorage.getItem('ngo_jwt') === session.access_token) {
          return;
        }
        try {
          const synced = await authService.syncActiveSupabaseSession();
          if (mounted && synced) {
            setUser({ ...synced, permissions: getEffectivePermissions(synced) });
            if (isAdminConsoleRole(synced.role)) {
              if (event === 'SIGNED_IN') await hydrateAdminData();
            } else {
              await hydrateDonorDonations(synced);
            }
          }
        } catch (error) {
          console.error('Supabase session synchronization failed:', error);
        }
      } else if (event === 'SIGNED_OUT') {
        lastAdminHydratedRef.current = 0;
        lastDonorHydratedRef.current = '';
        localStorage.removeItem('ngo_jwt');
        localStorage.removeItem('ngo_user');
        setPasswordRecoveryActive(false);
        setUser(null);
        setDonations(SEEDED_DONATIONS);
        setUsedPaymentIds(['PAY-GW-1001']);
        clearSupabaseAdminData();
      }
    });

    if (supabaseDataService.isEnabled()) {
      publicHydrationPromise = Promise.allSettled([
        supabaseDataService.fetchProgrammes(),
        supabaseDataService.fetchInstitutions(),
        supabaseDataService.fetchCampaigns(),
        supabaseDataService.fetchNews(),
        supabaseDataService.fetchImpactStats(),
        supabaseDataService.fetchHelpRequests(),
        supabaseDataService.fetchActivities(),
        supabaseDataService.fetchGallery(),
        supabaseDataService.fetchSuccessStories(),
        supabaseDataService.fetchAllSiteSettings()
      ]).then((results) => {
        if (!mounted) return;
        const [
          progRes, instRes, campRes, newsRes, impactRes, helpRes, actRes,
          galleryRes, storiesRes, settingsRes
        ] = results;
        if (progRes.status === 'fulfilled' && progRes.value?.length) setProgrammes(progRes.value);
        if (instRes.status === 'fulfilled' && instRes.value?.length) setInstitutions(instRes.value);
        if (campRes.status === 'fulfilled' && campRes.value?.length) setCampaigns(campRes.value);
        if (newsRes.status === 'fulfilled' && newsRes.value?.length) setNews(newsRes.value);
        if (impactRes.status === 'fulfilled' && impactRes.value?.length) setImpactStats(impactRes.value);
        if (helpRes.status === 'fulfilled' && helpRes.value?.length) setRequests(helpRes.value);
        if (actRes.status === 'fulfilled' && actRes.value?.length) setActivities(actRes.value);
        if (galleryRes.status === 'fulfilled' && galleryRes.value?.length) setChildrenPhotos(galleryRes.value);
        if (storiesRes.status === 'fulfilled' && storiesRes.value?.length) setStories(storiesRes.value);
        const siteSettings = settingsRes.status === 'fulfilled' && settingsRes.value ? settingsRes.value : {};
        if (siteSettings.home_banner) setHomeBanner(siteSettings.home_banner);
        if (Array.isArray(siteSettings.banner_posters)) setBannerPosters(siteSettings.banner_posters);
        if (Array.isArray(siteSettings.urgent_donations)) setUrgentDonations(siteSettings.urgent_donations);
        if (siteSettings.vision_mission && typeof siteSettings.vision_mission === 'object') {
          setVisionMission({ ...DEFAULT_VISION_MISSION, ...siteSettings.vision_mission });
        }
        if (Array.isArray(siteSettings.partner_network)) setPartnerNetwork(siteSettings.partner_network);
        if (Array.isArray(siteSettings.annual_reports)) setAnnualReports(siteSettings.annual_reports);
        if (siteSettings.policies_content && typeof siteSettings.policies_content === 'object') {
          setPoliciesContent({ ...DEFAULT_POLICIES, ...siteSettings.policies_content });
        }
        results.forEach((result) => {
          if (result.status === 'rejected') console.error('Supabase public content hydration failed:', result.reason);
        });
      });
    }

    syncSession().catch((error) => {
      if (mounted) console.error('Supabase session synchronization failed:', error);
    });

    return () => {
      mounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const recordAudit = (action, entityName, details, actorOverride = null) => {
    const actor = actorOverride || user;
    const entry = {
      id: `audit-${Date.now()}-${generateRandomHex(2)}`,
      timestamp: new Date().toISOString(),
      actorEmail: actor?.email || 'anonymous@public',
      actorRole: actor?.role || ROLES.PUBLIC_VISITOR,
      action,
      entityName,
      details
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 250));
  };

  const ensureUserUniqueId = (account) => {
    if (!account) return '';
    if (account.uniqueId) return account.uniqueId;
    return generateUniqueMemberId(account.role);
  };

  const persistSession = (account, token = `demo-jwt-${generateRandomHex(6)}`) => {
    const resolvedUniqueId = ensureUserUniqueId(account);
    if (!account.uniqueId && account.id) {
      setUsers((prev) => prev.map((u) => (u.id === account.id ? { ...u, uniqueId: resolvedUniqueId } : u)));
    }
    const sessionUser = sanitizeUserForSession({
      ...account,
      uniqueId: resolvedUniqueId,
      permissions: getEffectivePermissions(account),
      token
    });
    localStorage.setItem('ngo_jwt', token);
    localStorage.setItem('ngo_user', JSON.stringify(sessionUser));
    setUser(sessionUser);
    return sessionUser;
  };

  const loginWithBackend = async (identifier, password, options = {}) => {
    const cleanIdentifier = String(identifier || '').trim().toLowerCase();
    checkRateLimit(loginAttemptsRef, cleanIdentifier, 'login');
    try {
      const data = await authService.login(cleanIdentifier, password);
      if (options.adminOnly && !isAdminConsoleRole(data.role)) {
        authService.logout();
        setUser(null);
        throw new Error('This portal is restricted to Trust Staff and Super Admin accounts.');
      }
      clearAttempts(loginAttemptsRef, cleanIdentifier);
      const normalized = persistSession(data, data.token);
      recordAudit('USER_LOGIN', 'Auth', `Signed in via backend (${normalized.role}, ${normalized.uniqueId}).`, normalized);
      if (normalized?.email && !isAdminConsoleRole(normalized.role)) {
        donationService.getMyDonations(normalized.email).then((serverRows) => {
          if (!Array.isArray(serverRows)) return;
          setDonations((prev) => {
            const serverById = new Map(serverRows.map((row) => [String(row.id), row]));
            const remainingLocal = prev.filter((item) => !serverById.has(String(item.id)));
            return [...serverRows, ...remainingLocal];
          });
        }).catch(() => {});
      }
      return normalized;
    } catch (err) {
      const errStatus = err?.response?.status;
      if (errStatus === 400 || errStatus === 401 || errStatus === 403 || errStatus === 429) {
        registerFailedAttempt(loginAttemptsRef, cleanIdentifier, 'login', 'Auth');
        recordAudit('LOGIN_FAILED', 'Auth', `Failed login attempt for ${cleanIdentifier}.`, { email: cleanIdentifier, role: ROLES.PUBLIC_VISITOR });
        const loginErr = new Error(err?.response?.data?.message || 'Incorrect password. Please retry or click "Forgot password?".');
        loginErr.needsConfirmation = Boolean(err?.response?.data?.needsConfirmation);
        loginErr.email = err?.response?.data?.email || '';
        throw loginErr;
      }
      if (err?.message?.includes('restricted to Trust Staff')) {
        throw err;
      }
      if (err?.code === 'ECONNABORTED' || /timeout/i.test(String(err?.message || ''))) {
        throw new Error('Sign-in took too long to respond. Please check your connection and try again.');
      }
      if (!ENABLE_LOCAL_DEMO) {
        registerFailedAttempt(loginAttemptsRef, cleanIdentifier, 'login', 'Auth');
        throw new Error(err?.message || 'Authentication service is currently unavailable. Please try again shortly.');
      }

      const directory = await ensureSeededUsers();
      const matched = directory.find((item) => (
        item.email.toLowerCase() === cleanIdentifier
        || (item.uniqueId && item.uniqueId.toLowerCase() === cleanIdentifier)
      ));
      if (!matched) {
        registerFailedAttempt(loginAttemptsRef, cleanIdentifier, 'login', 'Auth');
        recordAudit('LOGIN_FAILED', 'Auth', `Unknown account login attempt for ${cleanIdentifier}.`, { email: cleanIdentifier, role: ROLES.PUBLIC_VISITOR });
        throw new Error('Invalid email / Unique ID or password.');
      }
      if (!matched.active) {
        recordAudit('LOGIN_BLOCKED', 'Auth', `Suspended account login blocked for ${matched.email}.`, { email: matched.email, role: matched.role });
        throw new Error('This account has been deactivated by an administrator.');
      }
      const valid = await verifyPassword(password, matched.passwordSalt, matched.passwordHash);
      if (!valid) {
        registerFailedAttempt(loginAttemptsRef, cleanIdentifier, 'login', 'Auth');
        recordAudit('LOGIN_FAILED', 'Auth', `Incorrect password attempt for ${matched.email}.`, { email: matched.email, role: matched.role });
        throw new Error('Invalid email / Unique ID or password.');
      }
      if (options.adminOnly && !isAdminConsoleRole(matched.role)) {
        recordAudit('ADMIN_LOGIN_DENIED', 'Auth', `Non-staff account (${matched.role}) blocked from Admin Login.`, matched);
        throw new Error('Donor and Applicant accounts must sign in on the main Sign In page.');
      }

      // Seamlessly upgrade any legacy SHA-256 hash or missing uniqueId
      const resolvedUniqueId = ensureUserUniqueId(matched);
      if (!String(matched.passwordHash || '').startsWith('pbkdf2_sha256$') || !matched.uniqueId) {
        const nextSalt = generateRandomHex(16);
        const nextHash = await hashPassword(password, nextSalt);
        setUsers((prev) => prev.map((u) => (
          u.id === matched.id
            ? { ...u, uniqueId: resolvedUniqueId, passwordSalt: nextSalt, passwordHash: nextHash }
            : u
        )));
      }

      clearAttempts(loginAttemptsRef, cleanIdentifier);
      const sessionUser = persistSession({ ...matched, uniqueId: resolvedUniqueId });
      recordAudit('USER_LOGIN', 'Auth', `Signed in (${sessionUser.role}, ${sessionUser.uniqueId}).`, sessionUser);
      return sessionUser;
    }
  };

  const registerAccount = async ({ fullName, email, phone, password, role = ROLES.DONOR, linkReference = '', linkContact = '', website = '', formStartedAt = 0 }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const safeRole = role === ROLES.ASSISTANCE_APPLICANT ? ROLES.ASSISTANCE_APPLICANT : ROLES.DONOR;

    try {
      const regPayload = { fullName, email: cleanEmail, phone, password, website, formStartedAt };
      const apiCall = safeRole === ROLES.ASSISTANCE_APPLICANT
        ? authService.registerApplicant(regPayload)
        : authService.registerDonor(regPayload);
      const data = await apiCall;
      if (data?.requiresEmailConfirmation || (!data?.token && data?.message)) {
        recordAudit('USER_REGISTERED', 'User', `Registered ${safeRole} account (${cleanEmail}).`, { email: cleanEmail, role: safeRole });
        return data;
      }
      const normalized = persistSession(data, data.token);
      recordAudit('USER_REGISTERED', 'User', `Registered ${safeRole} account via backend.`, normalized);
      return normalized;
    } catch (err) {
      const regStatus = err?.response?.status;
      if (regStatus === 400 || regStatus === 409 || regStatus === 429) {
        throw new Error(err?.response?.data?.message || 'Unable to register with those details.');
      }
      if (!ENABLE_LOCAL_DEMO) {
        throw new Error(err?.message || 'Registration service is currently unavailable. Please try again shortly.');
      }
      const directory = await ensureSeededUsers();
      if (directory.some((item) => item.email.toLowerCase() === cleanEmail)) {
        throw new Error('An account with this email already exists. Please sign in instead.');
      }

      const salt = generateRandomHex(16);
      const passwordHash = await hashPassword(password, salt);
      const uniqueId = generateUniqueMemberId(safeRole);
      const newUser = {
        id: `usr-${Date.now()}`,
        uniqueId,
        fullName: fullName.trim(),
        email: cleanEmail,
        phone: String(phone || '').trim(),
        role: safeRole,
        permissions: [],
        active: true,
        passwordSalt: salt,
        passwordHash,
        createdAt: new Date().toISOString()
      };
      setUsers((prev) => [newUser, ...prev]);

      if (safeRole === ROLES.DONOR) {
        setDonations((prev) => prev.map((d) => (
          !d.donorUserId && d.donorEmail?.toLowerCase() === cleanEmail
            ? { ...d, donorUserId: newUser.id, donorUniqueId: d.donorUniqueId || uniqueId }
            : d
        )));
      }
      if (safeRole === ROLES.ASSISTANCE_APPLICANT) {
        setAssistanceRequests((prev) => prev.map((req) => {
          const emailMatch = req.email && req.email.toLowerCase() === cleanEmail;
          const refMatch = linkReference && req.referenceNumber?.toUpperCase() === linkReference.trim().toUpperCase()
            && (
              req.phone?.replace(/\D/g, '') === String(linkContact || phone || '').replace(/\D/g, '')
              || req.email?.toLowerCase() === String(linkContact || cleanEmail).trim().toLowerCase()
              || req.verificationCode === String(linkContact || '').trim().toUpperCase()
            );
          return (emailMatch || refMatch) && !req.applicantUserId
            ? { ...req, applicantUserId: newUser.id }
            : req;
        }));
      }

      const sessionUser = persistSession(newUser);
      recordAudit('USER_REGISTERED', 'User', `Registered new ${safeRole} account (${cleanEmail}).`, sessionUser);
      return sessionUser;
    }
  };

  const requestPasswordReset = async (email) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    try {
      const data = await authService.forgotPassword(cleanEmail);
      recordAudit('PASSWORD_RESET_REQUESTED', 'Auth', `Password reset requested for ${cleanEmail}.`, { email: cleanEmail, role: ROLES.PUBLIC_VISITOR });
      return data;
    } catch (err) {
      if (!ENABLE_LOCAL_DEMO) {
        throw new Error(err?.message || 'Password reset service is currently unavailable. Please try again shortly.');
      }
      const directory = await ensureSeededUsers();
      const matched = directory.find((item) => item.email.toLowerCase() === cleanEmail);
      if (matched) {
        const rawToken = `RST-${generateRandomHex(6).toUpperCase()}`;
        const tokenHash = await hashSecret(rawToken, cleanEmail);
        const expiresAt = Date.now() + 15 * 60 * 1000;
        setResetTokens((prev) => [
          { email: cleanEmail, tokenHash, expiresAt, used: false },
          ...prev.filter((item) => item.email !== cleanEmail)
        ]);
        recordAudit('PASSWORD_RESET_REQUESTED', 'Auth', `Issued 15-minute reset token for ${cleanEmail}.`, { email: cleanEmail, role: matched.role });
        return {
          message: 'If an account exists for that email, reset instructions have been prepared.',
          demoResetToken: rawToken
        };
      }
      recordAudit('PASSWORD_RESET_REQUESTED', 'Auth', `Password reset requested for unverified email ${cleanEmail}.`, { email: cleanEmail, role: ROLES.PUBLIC_VISITOR });
      return {
        message: 'If an account exists for that email, reset instructions have been prepared.'
      };
    }
  };

  const resetPasswordWithToken = async (token, newPassword) => {
    const cleanToken = String(token || '').trim().toUpperCase();
    try {
      const data = await authService.resetPassword(cleanToken, newPassword);
      setPasswordRecoveryActive(false);
      recordAudit('PASSWORD_RESET_COMPLETED', 'Auth', 'Password updated via backend reset token.');
      return data;
    } catch (err) {
      if (err?.response?.status === 400 || err?.response?.status === 404) {
        throw new Error(err?.response?.data?.message || 'Invalid or expired reset token.');
      }
      if (!ENABLE_LOCAL_DEMO) {
        throw new Error(err?.message || 'Password reset verification failed.');
      }
      const now = Date.now();
      let matchedEntry = null;
      for (const entry of resetTokens) {
        if (entry.used || entry.expiresAt < now) continue;
        const ok = await verifySecret(cleanToken, entry.email, entry.tokenHash);
        if (ok) {
          matchedEntry = entry;
          break;
        }
      }
      if (!matchedEntry) {
        throw new Error('Invalid or expired password reset token.');
      }

      const newSalt = generateRandomHex(16);
      const newHash = await hashPassword(newPassword, newSalt);
      setUsers((prev) => prev.map((u) => (
        u.email.toLowerCase() === matchedEntry.email
          ? { ...u, passwordSalt: newSalt, passwordHash: newHash }
          : u
      )));
      setResetTokens((prev) => prev.map((entry) => (
        entry.email === matchedEntry.email && entry.tokenHash === matchedEntry.tokenHash
          ? { ...entry, used: true }
          : entry
      )));
      recordAudit('PASSWORD_RESET_COMPLETED', 'Auth', `Password reset completed for ${matchedEntry.email}.`, { email: matchedEntry.email, role: ROLES.PUBLIC_VISITOR });
      return { message: 'Password has been reset securely. You can now sign in.' };
    }
  };

  const createStaffOrUserByAdmin = async ({ fullName, email, phone, password, role, permissions = [] }) => {
    if (user?.role !== ROLES.SUPER_ADMIN) {
      throw new Error('Only Super Admin can create user accounts or assign permissions.');
    }
    const cleanEmail = String(email || '').trim().toLowerCase();
    const directory = await ensureSeededUsers();
    if (directory.some((item) => item.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const salt = generateRandomHex(16);
    const passwordHash = await hashPassword(password, salt);
    const created = {
      id: `usr-${Date.now()}`,
      uniqueId: generateUniqueMemberId(role),
      fullName: fullName.trim(),
      email: cleanEmail,
      phone: String(phone || '').trim(),
      role,
      permissions: role === ROLES.TRUST_STAFF ? permissions : [],
      active: true,
      passwordSalt: salt,
      passwordHash,
      createdAt: new Date().toISOString()
    };
    setUsers((prev) => [created, ...prev]);
    recordAudit('USER_CREATED', 'User', `Created ${role} account for ${cleanEmail}.`);
    return sanitizeUserForSession(created);
  };

  const updateUserAccessByAdmin = (userId, { role, permissions, active }) => {
    if (user?.role !== ROLES.SUPER_ADMIN) {
      throw new Error('Only Super Admin can modify roles, permissions, or user status.');
    }
    setUsers((prev) => prev.map((item) => {
      if (item.id !== userId) return item;
      const nextRole = role || item.role;
      const nextPerms = nextRole === ROLES.TRUST_STAFF ? (permissions ?? item.permissions ?? []) : [];
      return {
        ...item,
        role: nextRole,
        permissions: nextPerms,
        active: typeof active === 'boolean' ? active : item.active
      };
    }));
    const target = users.find((u) => u.id === userId);
    recordAudit(
      'USER_ACCESS_UPDATED',
      'User',
      `Updated access for ${target?.email || userId}: role=${role || target?.role}, active=${typeof active === 'boolean' ? active : target?.active}.`
    );
  };

  const createDonationOrder = async (payload) => {
    if (!payload?.donorName?.trim() || !payload?.donorEmail?.trim() || !validatePhone(payload?.donorPhone)) {
      throw new Error('Donor full name, valid email, and mandatory 10–15 digit phone number are required.');
    }
    const cleanEmail = payload.donorEmail.trim().toLowerCase();
    const matchedUser = user?.email?.toLowerCase() === cleanEmail && user?.uniqueId
      ? user
      : users.find((u) => u.email?.toLowerCase() === cleanEmail);
    const existingGuestId = donations.find(
      (d) => d.donorEmail?.toLowerCase() === cleanEmail && d.donorUniqueId
    )?.donorUniqueId;
    const donorUniqueId = matchedUser?.uniqueId || existingGuestId || generateUniqueMemberId('GUEST_DONOR');

    const cleanPayload = {
      ...payload,
      donorName: payload.donorName.trim(),
      donorEmail: cleanEmail,
      donorPhone: String(payload.donorPhone).trim(),
      donorUniqueId,
      amount: Number(payload.amount),
      donorUserId: user?.role === ROLES.DONOR ? user.id : (matchedUser?.id || null),
      isGuest: !user || user.role !== ROLES.DONOR,
      anonymousPublic: Boolean(payload.anonymousPublic)
    };

    try {
      const created = await donationService.createDonation({
        donorName: cleanPayload.donorName,
        donorEmail: cleanPayload.donorEmail,
        donorPhone: cleanPayload.donorPhone,
        amount: cleanPayload.amount,
        frequency: cleanPayload.frequency,
        purpose: cleanPayload.purpose,
        programmeId: cleanPayload.programmeId ? Number(cleanPayload.programmeId) : null,
        campaignId: cleanPayload.campaignId ? Number(cleanPayload.campaignId) : null,
        anonymousPublic: cleanPayload.anonymousPublic
      }, { requireBackend: true });
      const order = await donationService.createPaymentOrder(created.id, created.checkoutToken || '');
      const record = {
        ...created,
        ...cleanPayload,
        id: created.id,
        status: 'PENDING',
        gatewayOrderId: order.gatewayOrderId,
        gatewayKeyId: order.keyId,
        gatewayAmount: order.amount,
        gatewayCurrency: order.currency,
        createdAt: new Date().toISOString().slice(0, 10)
      };
      setDonations((prev) => [record, ...prev]);
      recordAudit('DONATION_ORDER_CREATED', 'Donation', `Created order ${order.gatewayOrderId} for ₹${cleanPayload.amount}.`);
      return { record, mode: 'backend' };
    } catch (err) {
      if (!ENABLE_LOCAL_DEMO) {
        if (err?.response?.data?.message) {
          throw new Error(err.response.data.message);
        }
        const fieldErrors = err?.response?.data?.fields;
        if (fieldErrors && typeof fieldErrors === 'object') {
          const firstMessage = Object.values(fieldErrors).find((msg) => typeof msg === 'string' && msg.trim());
          if (firstMessage) {
            throw new Error(firstMessage);
          }
        }
        if (err?.response?.status === 502) {
          throw new Error(err.response.data?.message || 'The payment provider is unavailable. Please try again later.');
        }
        if (err?.message?.includes('Backend API is not configured')) {
          throw new Error(err.message);
        }
        if (!err?.response) {
          throw new Error('Cannot reach the payment backend. Start the Spring Boot service or set VITE_API_BASE_URL to its public API URL.');
        }
        throw new Error('Razorpay could not create the payment order. Check the backend payment configuration and try again.');
      }
      const localId = `DON-${Date.now().toString().slice(-6)}`;
      const gatewayOrderId = `ORD-${generateRandomHex(5).toUpperCase()}`;
      const orderNonce = generateRandomHex(16);
      const expectedSig = await hashSecret(`${gatewayOrderId}|${cleanPayload.amount}`, orderNonce);
      gatewayOrderSecretsRef.current.set(gatewayOrderId, expectedSig);
      const storedRecord = {
        ...cleanPayload,
        id: localId,
        status: 'PENDING',
        gatewayOrderId,
        createdAt: new Date().toISOString().slice(0, 10)
      };
      setDonations((prev) => [storedRecord, ...prev]);
      recordAudit('DONATION_ORDER_CREATED', 'Donation', `Created pending order ${gatewayOrderId} (₹${cleanPayload.amount}, guest=${cleanPayload.isGuest}).`);
      return { record: { ...storedRecord, gatewayToken: expectedSig }, mode: 'offline' };
    }
  };

  const verifyDonationPayment = async ({ donationId, gatewayOrderId, gatewayPaymentId, signature, orderRecord = null }) => {
    const cleanPaymentId = String(gatewayPaymentId || '').trim();
    if (!cleanPaymentId) {
      throw new Error('Gateway payment ID is required for verification.');
    }
    if (usedPaymentIds.includes(cleanPaymentId)) {
      recordAudit('DUPLICATE_PAYMENT_BLOCKED', 'Payment', `Blocked duplicate gateway payment ID ${cleanPaymentId}.`);
      throw new Error('Duplicate payment detected. This payment reference was already processed.');
    }

    const existing = donations.find((d) => String(d.id) === String(donationId) || d.gatewayOrderId === gatewayOrderId) || orderRecord;
    if (existing?.status === 'SUCCESS') {
      throw new Error('This donation order is already verified.');
    }

    const targetDonationId = existing?.id || donationId;
    if (!targetDonationId || !gatewayOrderId) {
      throw new Error('Donation order details are missing for verification.');
    }

    try {
      const verifiedTx = await donationService.verifyPayment({
        donationId: targetDonationId,
        gatewayOrderId,
        gatewayPaymentId: cleanPaymentId,
        signature
      });
      setUsedPaymentIds((prev) => [...prev, cleanPaymentId]);
      const receiptNumber = `80G-${new Date().getFullYear()}-${String(targetDonationId).slice(-4)}`;
      const verifiedRecord = {
        ...(existing || { id: targetDonationId, gatewayOrderId }),
        status: 'SUCCESS',
        gatewayPaymentId: cleanPaymentId,
        receiptNumber,
        verifiedAt: verifiedTx.verifiedAt || new Date().toISOString()
      };
      setDonations((prev) => {
        const hasExisting = prev.some((d) => String(d.id) === String(targetDonationId) || d.gatewayOrderId === gatewayOrderId);
        return hasExisting
          ? prev.map((d) => (String(d.id) === String(targetDonationId) || d.gatewayOrderId === gatewayOrderId ? { ...d, ...verifiedRecord } : d))
          : [verifiedRecord, ...prev];
      });
      if (existing?.campaignId) {
        setCampaigns((prev) => prev.map((c) => (
          String(c.id) === String(existing.campaignId)
            ? { ...c, raisedAmount: Number(c.raisedAmount || 0) + Number(existing.amount || 0) }
            : c
        )));
      }
      recordAudit('PAYMENT_VERIFIED', 'Payment', `Gateway verified payment ${cleanPaymentId} for order ${gatewayOrderId}.`);
      return verifiedRecord;
    } catch (err) {
      if (err?.response?.status === 400 || err?.response?.status === 404) {
        throw new Error(err?.response?.data?.message || 'Gateway signature verification failed.');
      }
      if (!ENABLE_LOCAL_DEMO) {
        throw new Error(err?.response?.data?.message || 'Payment verification service unavailable. Donation remains PENDING.');
      }
      if (!existing) {
        throw new Error('Donation order not found.');
      }
      const expectedGatewayToken = gatewayOrderSecretsRef.current.get(existing.gatewayOrderId);
      if (!expectedGatewayToken || !signature || !constantTimeEqual(signature, expectedGatewayToken)) {
        recordAudit('PAYMENT_SIGNATURE_FAILED', 'Payment', `Invalid gateway signature rejected for order ${existing.gatewayOrderId}.`);
        throw new Error('Invalid payment gateway signature. Donation remains PENDING.');
      }
      gatewayOrderSecretsRef.current.delete(existing.gatewayOrderId);

      const receiptNumber = `80G-${new Date().getFullYear()}-${generateRandomHex(2).toUpperCase()}`;
      const verifiedAt = new Date().toISOString();
      setUsedPaymentIds((prev) => [...prev, cleanPaymentId]);
      setDonations((prev) => prev.map((d) => (
        String(d.id) === String(existing.id)
          ? { ...d, status: 'SUCCESS', gatewayPaymentId: cleanPaymentId, receiptNumber, verifiedAt }
          : d
      )));
      if (existing.campaignId) {
        setCampaigns((prev) => prev.map((c) => (
          String(c.id) === String(existing.campaignId)
            ? { ...c, raisedAmount: Number(c.raisedAmount || 0) + Number(existing.amount || 0) }
            : c
        )));
      }
      recordAudit('PAYMENT_VERIFIED', 'Payment', `Gateway signature verified payment ${cleanPaymentId} (₹${existing.amount}).`);
      return { ...existing, status: 'SUCCESS', gatewayPaymentId: cleanPaymentId, receiptNumber, verifiedAt };
    }
  };

  const submitAssistanceRequest = async (form) => {
    const referenceNumber = generateReferenceNumber('TC-REQ');
    const verificationCode = generateVerificationCode();
    const record = {
      id: `direct-${Date.now()}`,
      referenceNumber,
      verificationCode,
      applicantUserId: user?.role === ROLES.ASSISTANCE_APPLICANT ? user.id : null,
      ...form,
      amount: Number(form.amount || 0),
      status: 'PENDING_VERIFICATION',
      submittedAt: new Date().toISOString().slice(0, 10),
      updates: [`Application received and assigned reference ${referenceNumber}.`]
    };
    if (supabaseDataService.isEnabled()) {
      await supabaseDataService.submitAssistanceRequest(record);
    }
    setAssistanceRequests((items) => [record, ...items]);
    recordAudit('ASSISTANCE_SUBMITTED', 'AssistanceRequest', `Submitted assistance request ${referenceNumber} (${form.category}).`);
    return record;
  };

  const verifyAndLookupAssistanceRequest = ({ referenceNumber, verifier }) => {
    const cleanRef = String(referenceNumber || '').trim().toUpperCase();
    const cleanVerifier = String(verifier || '').trim();
    if (!cleanRef || !cleanVerifier) {
      throw new Error('Please provide both your Reference Number and registered phone, email, or verification code.');
    }
    checkRateLimit(trackAttemptsRef, cleanRef, 'verification');
    const found = assistanceRequests.find((item) => item.referenceNumber?.toUpperCase() === cleanRef);
    if (!found) {
      registerFailedAttempt(trackAttemptsRef, cleanRef, 'request-lookup', 'AssistanceRequest');
      throw new Error('No request matched that Reference Number and verification detail.');
    }
    const phoneDigits = String(found.phone || '').replace(/\D/g, '');
    const inputDigits = cleanVerifier.replace(/\D/g, '');
    const matchesPhone = Boolean(phoneDigits && inputDigits && constantTimeEqual(phoneDigits, inputDigits));
    const matchesEmail = Boolean(found.email && constantTimeEqual(found.email.toLowerCase(), cleanVerifier.toLowerCase()));
    const matchesCode = Boolean(found.verificationCode && constantTimeEqual(found.verificationCode.toUpperCase(), cleanVerifier.toUpperCase()));

    if (!matchesPhone && !matchesEmail && !matchesCode) {
      registerFailedAttempt(trackAttemptsRef, cleanRef, 'request-lookup', 'AssistanceRequest');
      recordAudit('REQUEST_TRACK_DENIED', 'AssistanceRequest', `Failed verification check for ${cleanRef}.`);
      throw new Error('Verification failed. Please check the phone number, email, or verification code linked to this reference.');
    }

    clearAttempts(trackAttemptsRef, cleanRef);
    return {
      referenceNumber: found.referenceNumber,
      category: found.category,
      district: found.district,
      status: found.status,
      submittedAt: found.submittedAt,
      maskedContact: found.email ? maskEmail(found.email) : maskPhone(found.phone),
      updates: found.updates || ['Application is in queue for trust verification.']
    };
  };

  const lookupPaymentsByUniqueId = (query) => {
    const clean = String(query || '').trim().toUpperCase();
    if (!clean) return null;

    const matchedUser = users.find((u) => (
      u.uniqueId?.toUpperCase() === clean
      || String(u.id).toUpperCase() === clean
      || u.email?.toUpperCase() === clean
    ));

    const matchedDonations = donations.filter((d) => (
      d.donorUniqueId?.toUpperCase() === clean
      || String(d.id).toUpperCase() === clean
      || d.gatewayOrderId?.toUpperCase() === clean
      || d.gatewayPaymentId?.toUpperCase() === clean
      || d.receiptNumber?.toUpperCase() === clean
      || (matchedUser && (
        d.donorUserId === matchedUser.id
        || d.donorEmail?.toLowerCase() === matchedUser.email?.toLowerCase()
      ))
    ));

    if (!matchedUser && matchedDonations.length === 0) {
      return null;
    }

    const latestDonation = matchedDonations[0] || null;
    const verifiedDonations = matchedDonations.filter((d) => d.status === 'SUCCESS');
    const pendingDonations = matchedDonations.filter((d) => d.status !== 'SUCCESS');

    return {
      uniqueId: matchedUser?.uniqueId || latestDonation?.donorUniqueId || clean,
      fullName: matchedUser?.fullName || latestDonation?.donorName || 'Unknown',
      email: matchedUser?.email || latestDonation?.donorEmail || '—',
      phone: matchedUser?.phone || latestDonation?.donorPhone || '—',
      role: matchedUser?.role || (latestDonation?.isGuest ? 'GUEST_DONOR' : 'DONOR'),
      accountActive: matchedUser ? matchedUser.active !== false : null,
      totalPaid: verifiedDonations.reduce((sum, d) => sum + Number(d.amount || 0), 0),
      totalPending: pendingDonations.reduce((sum, d) => sum + Number(d.amount || 0), 0),
      verifiedCount: verifiedDonations.length,
      totalCount: matchedDonations.length,
      donations: matchedDonations
    };
  };

  const refreshMyDonations = async (emailOverride = null) => {
    const targetEmail = String(emailOverride || user?.email || '').trim().toLowerCase();
    if (!targetEmail) return [];
    const serverRows = await donationService.getMyDonations(targetEmail);
    if (Array.isArray(serverRows)) {
      setDonations((prev) => {
        const serverById = new Map(serverRows.map((row) => [String(row.id), row]));
        const remainingLocal = prev.filter((item) => !serverById.has(String(item.id)));
        return [...serverRows, ...remainingLocal];
      });
      return serverRows;
    }
    return [];
  };

  const logout = async () => {
    if (user) {
      recordAudit('USER_LOGOUT', 'Auth', `Signed out (${user.role}).`, user);
    }
    setPasswordRecoveryActive(false);
    setUser(null);
    setDonations(SEEDED_DONATIONS);
    setUsedPaymentIds(['PAY-GW-1001']);
    clearSupabaseAdminData();
    await authService.logout();
  };

  const safeUsersList = users.map(sanitizeUserForSession);

  return (
    <AuthContext.Provider
      value={{
        user,
        passwordRecoveryActive,
        users: safeUsersList,
        auditLogs,
        recordAudit,
        loginWithBackend,
        registerAccount,
        requestPasswordReset,
        resetPasswordWithToken,
        createStaffOrUserByAdmin,
        updateUserAccessByAdmin,
        logout,
        programmes, setProgrammes,
        institutions, setInstitutions,
        campaigns, setCampaigns,
        news, setNews,
        impactStats, setImpactStats,
        stories, setStories,
        childrenPhotos, setChildrenPhotos,
        homeBanner, setHomeBanner,
        bannerPosters, setBannerPosters,
        urgentDonations, setUrgentDonations,
        visionMission, setVisionMission,
        partnerNetwork, setPartnerNetwork,
        annualReports, setAnnualReports,
        policiesContent, setPoliciesContent,
        donations, setDonations,
        refreshMyDonations,
        createDonationOrder,
        verifyDonationPayment,
        lookupPaymentsByUniqueId,
        volunteers, setVolunteers,
        partnerships, setPartnerships,
        enquiries, setEnquiries,
        subscribers, setSubscribers,
        requests, setRequests,
        assistanceRequests, setAssistanceRequests,
        submitAssistanceRequest,
        verifyAndLookupAssistanceRequest,
        contributions, setContributions,
        activities, setActivities
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
