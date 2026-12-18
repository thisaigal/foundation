# TrustConnect / ThisaiGal NGO Platform — Security Audit & Intrusion Investigation Report

**Audit Date:** 2026-12-18  
**Scope:** Full read-only production-readiness security audit & suspected Support Admin intrusion investigation across React/Vite frontend, Vercel Serverless API (`/api/v1/*`), Spring Boot 3.3.5 backend, Supabase PostgreSQL + Auth + Storage + RLS, Razorpay payment gateway, and Git/deployment configuration.  
**Safety Compliance:** Strictly read-only inspection. Zero production records modified/deleted, zero live payments submitted, zero environment variables altered, zero secrets disclosed, zero destructive queries executed.

---

## 1. Executive Summary & Phase 1 Intrusion Investigation

### 1.1 Suspected Unauthorized Support Admin Access — Verdict

Based on read-only inspection of live Supabase Authentication (`auth.users`), `public.users`, `public.roles`, `public.audit_logs`, PostgreSQL triggers, RLS policies, Vercel Serverless APIs, and Spring Boot auth controllers:

1. **No active `TRUST_STAFF` / Support Admin account (`TRUST_STAFF`, `CONTENT_ADMIN`, `DONATION_MANAGER`, `VOLUNTEER_MANAGER`, `PARTNERSHIP_MANAGER`) exists in live Supabase (`public.users` or `auth.users`).**
2. **One suspicious automated registration was discovered in Supabase:**
   - **Account ID `6`** (`j***@gmail.com` / `TC-APP-2026-6FED99`, created `2026-12-11T02:44:26Z`): created via public signup with randomized full name (`ofhRiLFPNhObSqVnDDqbX`), US phone number (`5854018765`), `user_metadata.role = "ASSISTANCE_APPLICANT"`, `email_verified = false`, **no recorded `last_sign_in_at`**, and assigned **`DONOR`** in `public.users` with **`active = false`** (already deactivated).
   - **Conclusion:** Automated public signup spam — **not** an active Support Admin intrusion.
3. **Two `SUPER_ADMIN` rows exist in live `public.users`:**
   - **Row `id = 5`** (`thisaigalfoundation@gmail.com`, linked to Supabase Auth, `email_verified = true`, `active = true`, most recent login `2026-12-18T07:33:28Z`) — legitimate platform administrator account configured in `database/admin-supabase-setup.sql`.
   - **Row `id = 1`** (`admin@ngoplatform.org`, `unique_id = TC-ADM-2026-0001`, `supabase_auth_id = null`, `active = true`, `password_hash` prefix `$2a$10$`) — **CRITICAL CONFIRMED RISK**: legacy seeded default Super Admin account whose BCrypt hash corresponds to the publicly documented seed password in `database/seed-data.sql` (`line 10`).
4. **How Support Admin (`TRUST_STAFF`) Accounts Can Be Created:**
   - In Supabase Postgres (`database/supabase-schema.sql` lines `413-475`), the `on_auth_user_created` trigger (`handle_supabase_auth_user`) sanitizes `raw_user_meta_data->>'role'` strictly to `('DONOR', 'ASSISTANCE_APPLICANT')`, defaulting everything else to `'DONOR'`.
   - In Spring Boot (`SupabaseUserSyncService.java` lines `142-146`), `resolveSafePublicRole()` also restricts self-provisioned roles strictly to `'DONOR'` or `'ASSISTANCE_APPLICANT'`.
   - Elevated roles (`SUPER_ADMIN`, `TRUST_STAFF`, etc.) can only be granted through:
     - `AdminInvitationController` / `AdminController` (`SUPER_ADMIN` JWT required),
     - `frontend/api/v1/admin/users.js` (`SUPER_ADMIN` JWT required),
     - `InitialAdminBootstrapController` (`POST /api/v1/auth/bootstrap-admin`), or
     - **If an attacker exploits the legacy seeded `admin@ngoplatform.org` credential (Finding #1) or an unprotected bootstrap window (Finding #2).**
5. **Audit Log Blind Spot:** Live `public.audit_logs` currently contains only `3` `PAYMENT_VERIFIED` records (`2026-12-17`). Logins, user invitations, and CMS/role updates performed directly via client-side Supabase queries (`AuthContext.jsx` lines `311-323`) write to browser `localStorage` (`ngo_audit_logs`) instead of immutable server-side `public.audit_logs`, leaving no server-side login trail for historical investigation.

---

## 2. Project Architecture Summary

| Layer | Technology / Component | Observed Files |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 5, React Router 6, Bootstrap 5, Axios | `frontend/package.json`, `frontend/src/routes/AppRoutes.jsx` |
| **Serverless API** | Vercel Node.js ESM Functions (`/api/v1/*`) + Vite local middleware | `frontend/api/v1/**`, `frontend/vite.config.js` |
| **Backend API** | Spring Boot 3.3.5 (Java 21), Spring Security, JPA/Hibernate, JJWT 0.12.6 | `backend/pom.xml`, `backend/src/main/java/com/ngoplatform/**` |
| **Database & Auth** | Supabase PostgreSQL with RLS + Supabase Auth (GoTrue) + `ngo-media` bucket | `database/supabase-schema.sql`, `frontend/src/lib/supabaseClient.js` |
| **Payments** | Razorpay Checkout (`checkout.razorpay.com/v1/checkout.js`) + Orders/Payments REST | `frontend/src/components/forms/DonationForm.jsx`, `frontend/api/v1/payments/*`, `PaymentService.java` |
| **Hosting / Edge** | Vercel (`frontend/vercel.json`) / Docker Nginx (`deployment/nginx.conf`) | `frontend/vercel.json`, `docker-compose.yml` |

---

## 3. Confirmed Vulnerabilities

### Finding 1 — Seeded Default Super Admin Account Active with Publicly Known Credential
- **Severity:** **Critical**
- **Affected Files & Line Numbers:**
  - `database/seed-data.sql` line `10` (`-- Default demo Super Admin (BCrypt hash for: Admin@2026)`)
  - Historical commit `a79c399` (`database/supabase-seed.sql:18`, `frontend/src/context/AuthContext.jsx:110`)
  - Live Supabase `public.users` row `id = 1` (`admin@ngoplatform.org`, `role = SUPER_ADMIN`, `active = true`, `$2a$10$...`)
- **Root Cause:** Even though hardcoded credentials were later removed from `AuthContext.jsx` and `supabase-seed.sql`, the seeded `admin@ngoplatform.org` record (`id = 1`) with its BCrypt hash remains `active = TRUE` in the live `public.users` database, and Spring Boot's `AuthService.login()` (`AuthService.java:65-92`) validates local BCrypt hashes whenever enabled.
- **Evidence & Safe Reproduction Steps:** Read-only query on `public.users` confirmed row `id = 1` (`email: admin@ngoplatform.org`, `role: SUPER_ADMIN`, `active: true`, `hasPasswordHash: true`, `hashPrefix: $2a$10$`, `supabase_auth_id: null`). Sending `POST /api/v1/auth/login` to any running Spring Boot instance connected to this database with the seed email and seed password documented in `database/seed-data.sql:10` would authenticate as `SUPER_ADMIN`.
- **Potential Impact:** Full administrative takeover (`SUPER_ADMIN` JWT issued), enabling arbitrary creation/promotion of Support Admin (`TRUST_STAFF`) accounts, user deletion, and access to donor PII/reports.
- **Recommended Fix:** Deactivate (`active = false`) or delete row `id = 1` (`admin@ngoplatform.org`) in live `public.users`, remove the seed admin account/comment from `database/seed-data.sql`, and disable local password-hash authentication when Supabase Auth is active.
- **Verification Test:** Verify `POST /api/v1/auth/login` with the seed admin email returns `401 Unauthorized` and confirm no `public.users` rows with `supabase_auth_id IS NULL` have `active = TRUE`.
- **Production Risk:** **High if Spring Boot is ever exposed against this database**; lower on pure Vercel serverless (`api/v1/auth/login.js` signs in only through Supabase Auth, where `admin@ngoplatform.org` does not exist in `auth.users`).

---

### Finding 2 — Unauthenticated Initial Admin Bootstrap Endpoint Exposes Setup Email & Accepts Public `POST`
- **Severity:** **Critical**
- **Affected Files & Line Numbers:**
  - `backend/src/main/java/com/ngoplatform/config/SecurityConfig.java` lines `84-86` (`.permitAll()` on `/api/v1/auth/bootstrap-admin` and `/status`)
  - `backend/src/main/java/com/ngoplatform/controller/InitialAdminBootstrapController.java` lines `25-35`
  - `backend/src/main/java/com/ngoplatform/service/SupabaseAdminInvitationService.java` lines `79-99`
- **Root Cause:** `/api/v1/auth/bootstrap-admin/status` and `/api/v1/auth/bootstrap-admin` are publicly permitted without an installation secret/token. When `bootstrap-admin-email` is configured and no active Supabase Super Admin exists yet, any anonymous internet client can read the target email via `GET /status` and trigger a `SUPER_ADMIN` Supabase invite with attacker-chosen `fullName`.
- **Evidence & Safe Reproduction Steps:** Read `SecurityConfig.java:84-86` and `SupabaseAdminInvitationService.java:79-99`. Calling `GET /api/v1/auth/bootstrap-admin/status` returns `{ enabled, email, message }` unauthenticated.
- **Potential Impact:** Administrator email disclosure (`thisaigalfoundation@gmail.com` when unlinked), unsolicited admin invite triggers, and potential race-condition takeover during initial deployment before the legitimate admin claims the account.
- **Recommended Fix:** Require an explicit environment flag (`app.auth.bootstrap-admin.enabled=false` by default) plus a high-entropy one-time `X-Bootstrap-Token` verified via constant-time comparison, and stop returning the email address in `GET /status`.
- **Verification Test:** Add integration test verifying unauthenticated `POST /api/v1/auth/bootstrap-admin` without valid `X-Bootstrap-Token` returns `403/401` and `GET /status` never returns an email address.
- **Production Risk:** Mitigated today only because `thisaigalfoundation@gmail.com` is already an active Supabase Super Admin (`existsActiveSupabaseSuperAdmin() == true`), returning `409 Conflict` if called now, unless that account is ever deactivated.

---

### Finding 3 — Sequential Numeric IDOR & Unauthenticated PII Exposure on `POST /api/v1/payments/create`
- **Severity:** **High**
- **Affected Files & Line Numbers:**
  - `frontend/api/v1/payments/create.js` lines `14-69`, `108-117`
  - `backend/src/main/java/com/ngoplatform/config/SecurityConfig.java` lines `95-99`
  - `backend/src/main/java/com/ngoplatform/service/PaymentService.java` lines `54-107`, `190-201`
- **Root Cause:** `POST /api/v1/payments/create` accepts an unauthenticated sequential integer `donationId` (`1, 2, 3...`), creates (or returns existing) Razorpay order details, and returns full donor PII (`donorName`, `donorEmail`, `donorPhone`) in the HTTP `200` JSON response.
- **Evidence & Safe Reproduction Steps:** Inspected `frontend/api/v1/payments/create.js:15-69,108-117`. An anonymous script iterating `donationId = 19, 22, ...` over `POST /api/v1/payments/create` receives the donor's full name, email address, and phone number for every `PENDING` donation, and can generate unwanted Razorpay orders for arbitrary pending donations.
- **Potential Impact:** Automated harvesting of donor PII (GDPR / privacy breach) and Razorpay order creation abuse / rate exhaustion.
- **Recommended Fix:** Issue a signed HMAC-SHA256 `checkoutToken` (bound to `donationId` and short expiry) from `POST /api/v1/donations`, require it on `POST /api/v1/payments/create` (or valid owner/admin session), and remove raw `donorEmail`/`donorPhone` or mask them in unauthenticated responses.
- **Verification Test:** Test `POST /api/v1/payments/create` with an arbitrary `donationId` and missing/invalid `checkoutToken`; verify `403 Forbidden`.
- **Production Risk:** **Active right now** on `https://www.thisaigal.org/api/v1/payments/create`.

---

### Finding 4 — Email-Based Account Enumeration & Unauthorized Attribution in Guest Donations (`POST /api/v1/donations`)
- **Severity:** **High**
- **Affected Files & Line Numbers:**
  - `frontend/api/v1/donations/index.js` lines `71-93`, `95-118`
- **Root Cause:** When an **unauthenticated** request arrives at `POST /api/v1/donations` with any `donorEmail`, lines `72-81` query `public.users` by email (`ilike`), attach that user's internal `id` (`donor_user_id`) and `unique_id` (`donor_unique_id`) to the new `PENDING` donation, and return `donorUniqueId` (`TC-DNR-...` or `TC-ADM-...`) directly in the JSON response (`line 118`).
- **Evidence & Safe Reproduction Steps:** Inspected `frontend/api/v1/donations/index.js:71-118`. Submitting an unauthenticated `POST /api/v1/donations` with a known email (e.g. an admin or donor email) immediately reveals their internal `donorUniqueId` (`TC-DNR-...`) and injects arbitrary `PENDING` donation rows into their `/donor/dashboard`.
- **Potential Impact:** Registered user enumeration, theft of private `Unique Donor ID` identifiers (which are also accepted on the login page), and pollution of donors' personal dashboards with spoofed `PENDING` entries.
- **Recommended Fix:** Only link `donor_user_id` and reuse a user's `unique_id` when the caller is **authenticated** as that user (`authUser?.email?.toLowerCase() === donorEmail`). Unauthenticated guest donations should always receive a guest `TC-GST-...` ID and `donor_user_id = null`.
- **Verification Test:** Submit unauthenticated `POST /api/v1/donations` with a registered donor email; verify `donor_user_id` is `null` and a fresh `TC-GST-...` ID is returned instead of the user's `TC-DNR-...` ID.
- **Production Risk:** **Active right now** on `https://www.thisaigal.org/api/v1/donations`.

---

### Finding 5 — Missing Rate Limiting on Vercel Serverless Auth, Donation & Payment Endpoints
- **Severity:** **High**
- **Affected Files & Line Numbers:**
  - `frontend/api/v1/auth/login.js` lines `12-89`
  - `frontend/api/v1/donations/index.js` lines `31-122`
  - `frontend/api/v1/payments/create.js`, `frontend/api/v1/payments/verify.js`
- **Root Cause:** While Spring Boot enforces `RateLimitingFilter.java` (`10 req/min` on auth, `30 req/min` on donations/payments), the deployed Vercel serverless API (`/api/v1/*`) has zero rate limiting or bot/CAPTCHA protection.
- **Potential Impact:** Brute-force / credential stuffing against `POST /api/v1/auth/login` (using either email or `TC-...` Unique IDs), database flooding via `POST /api/v1/donations`, and Razorpay `/orders` quota exhaustion via `POST /api/v1/payments/create`.
- **Recommended Fix:** Enable Vercel WAF rate-limiting rules on `/api/v1/auth/*`, `/api/v1/donations`, and `/api/v1/payments/*` (plus application-level distributed rate limiting via Upstash Redis / Supabase) and add Cloudflare Turnstile / hCaptcha on public auth & donation endpoints.
- **Verification Test:** Send >15 rapid `POST /api/v1/auth/login` requests in staging and assert HTTP `429 Too Many Requests` with `Retry-After`.
- **Production Risk:** **Active right now** on Vercel deployments.

---

### Finding 6 — Razorpay Webhook Verifies Signature Only Without Updating Pending Donations or Ensuring Idempotency
- **Severity:** **High**
- **Affected Files & Line Numbers:**
  - `frontend/api/v1/payments/webhook.js` lines `13-31`
  - `backend/src/main/java/com/ngoplatform/controller/PaymentController.java` lines `31-41`
  - `frontend/api/v1/payments/verify.js` lines `111-124` (non-atomic `raised_amount` read-modify-write)
- **Root Cause:** Both webhook handlers return `200 OK` (`{ status: 'webhook verified' }`) immediately after HMAC check without updating `transactions`/`donations` on `payment.captured` or `order.paid` events. Additionally, `frontend/api/v1/payments/verify.js:111-124` updates `campaigns.raised_amount` with a non-atomic read-then-write (`Number(camp.raised_amount) + Number(donation.amount)`), which can lose updates under concurrent payments.
- **Potential Impact:** Real payments captured in Razorpay remain `PENDING` if a donor loses connectivity or closes the tab before the frontend callback executes; concurrent verified donations to the same campaign can undercount `raised_amount`.
- **Recommended Fix:** Process `payment.captured` / `order.paid` inside `webhook.js` & `PaymentService.java` using idempotent `transactions.gateway_payment_id` uniqueness checks and atomic `WHERE status = 'PENDING'` conditional updates, plus an atomic Postgres RPC (`increment_campaign_raised_amount`) instead of read-modify-write.
- **Verification Test:** Replay a signed sandbox `payment.captured` webhook payload twice in local/staging; confirm first call marks donation `SUCCESS` once and second call is an idempotent no-op without double-counting `raised_amount`.
- **Production Risk:** Moderate until Live Mode traffic scales; leaves orphaned `PENDING` donations whenever checkout closes prematurely.

---

### Finding 7 — Supabase RLS Helper `is_jwt_email_verified()` Trusts Mutable `user_metadata`
- **Severity:** **High**
- **Affected Files & Line Numbers:**
  - `database/supabase-schema.sql` lines `492-502`
  - Used in lines `515`, `535`, `574` (`current_public_user_id`, `current_user_role`, `has_staff_permission`), `623` (`users_select_self_or_admin`), and `732` (`donations_select_own_or_staff`)
- **Root Cause:** `is_jwt_email_verified()` evaluates `COALESCE((auth.jwt()->>'email_verified')::boolean, (auth.jwt()->'user_metadata'->>'email_verified')::boolean, FALSE)`. In Supabase Auth, `user_metadata` is user-writable via `supabase.auth.updateUser({ data: ... })`, whereas `email_confirmed_at` / `app_metadata` is immutable by clients.
- **Potential Impact:** While `on_auth_user_created` already blocks non-confirmed linking (`NEW.email_confirmed_at IS NOT NULL`) and blocks elevated role registration, relying on `user_metadata` inside RLS email-fallback matching violates least-privilege design if Supabase ever allows unconfirmed email claims or metadata tampering.
- **Recommended Fix:** Update `is_jwt_email_verified()` in `database/supabase-schema.sql` to check only trusted server-controlled JWT claims (`auth.jwt()->>'email_confirmed_at' IS NOT NULL` or `(auth.jwt()->'app_metadata'->>'email_verified')::boolean`) and remove `user_metadata` trust.
- **Verification Test:** Verify an unconfirmed user updating `user_metadata.email_verified = true` still fails `public.is_jwt_email_verified()` (`FALSE`).
- **Production Risk:** Low-to-Medium currently (Supabase GoTrue issues `email` matching verified identities unless autoconfirm/unverified sign-ins are enabled), **High defense-in-depth priority**.

---

### Finding 8 — Outdated Package Vulnerabilities (`vite` Critical, `react-router-dom` High)
- **Severity:** **High** (`react-router-dom` production impact) / **Critical** (`vite` dev dependency)
- **Affected Files:** `frontend/package.json` (`react-router-dom`, `vite`, `esbuild`)
- **Evidence (`npm audit --json`):**
  - `react-router` / `react-router-dom` (**High / Moderate**): Open redirect bypasses via backslash/tab characters (CVE-2025-68470 / CVE-2026-53669) and ReDoS in `matchPath`/`matchRoutes`. Fix available (`react-router-dom@7.18.8` or patched 6.x).
  - `vite` & `esbuild` (**Critical / Moderate**): Dev-server path traversal (`server.fs.deny` Windows bypass), cross-origin middleware issues, and Windows `launch-editor` UNC/command flaws. Does not run in Vercel static/serverless production, but affects developer environments (`npm run dev`).
- **Recommended Fix:** Upgrade `vite` and `react-router-dom` to patched non-vulnerable releases and re-verify `npm audit` and `npm run build`.
- **Verification Test:** Run `npm audit --omit=dev` (0 High/Critical) and full `npm audit` + regression smoke tests on all routes.

---

### Finding 9 — Incomplete Server-Side Audit Trail for Direct-Supabase Admin Actions
- **Severity:** **Medium**
- **Affected Files & Line Numbers:**
  - `frontend/src/context/AuthContext.jsx` lines `311-323` (`recordAudit` writes only to React state + `localStorage`)
  - `frontend/src/services/supabaseDataService.js` (CMS mutations on `programmes`, `campaigns`, `institutions`, `help_requests`, `assistance_requests`, `volunteers`, `site_settings`, and `updateAdminUserAccess`)
  - `database/supabase-schema.sql` lines `806-810` (`audit_logs` has SELECT policy only; browser client cannot insert immutable server audit logs)
- **Root Cause:** Direct browser-to-Supabase admin writes (updating status, editing content, or toggling access) bypass backend controllers and record audit events only in the admin user's browser `localStorage`, which disappears on logout/cache clear and cannot be reviewed centrally during a security investigation.
- **Potential Impact:** Insufficient forensic visibility during suspected admin compromises (e.g., inability to query login history or CMS/role edits from `public.audit_logs`).
- **Recommended Fix:** Route sensitive admin mutations (`updateAdminUserAccess`, `delete*`, `assistance_requests`, `site_settings`) through authenticated Vercel serverless APIs (or Postgres `AFTER INSERT/UPDATE/DELETE` audit triggers) writing to `public.audit_logs` via `supabaseAdmin`.

---

### Finding 10 — Legacy Staff Roles Bypass Granular Permission Checks & `deployment/nginx.conf` CSP Drift
- **Severity:** **Medium**
- **Affected Files & Line Numbers:**
  - `frontend/src/utils/rbac.js` lines `39-68` (`LEGACY_ROLE_PERMISSIONS` vs `TRUST_STAFF` `STAFF_PERMISSIONS`)
  - `backend/src/main/java/com/ngoplatform/controller/AdminController.java` lines `26-51`
  - `deployment/nginx.conf` line `12` (CSP missing `https://checkout.razorpay.com`, `https://cdn.razorpay.com`, `https://lumberjack.razorpay.com`; HTTP-only server block without TLS/HSTS)
  - `frontend/vercel.json` line `11` (`style-src 'self' 'unsafe-inline'`; broad `img-src 'self' data: https:`)
- **Root Cause:**
  1. Legacy role names (`CONTENT_ADMIN`, `DONATION_MANAGER`, `VOLUNTEER_MANAGER`, `PARTNERSHIP_MANAGER`) are hardcoded across SQL RLS, Spring Boot `@PreAuthorize`, and React `rbac.js` separately; any mismatch (e.g. `DONATION_MANAGER` vs `TRUST_STAFF` with `DONATIONS` permission) creates inconsistent enforcement across Spring Boot, Serverless APIs, and RLS.
  2. `deployment/nginx.conf` was not updated alongside `frontend/vercel.json` when Razorpay domains were added, and lacks TLS termination / HSTS if used directly without a TLS proxy.
- **Recommended Fix:** Consolidate all staff permissions under `TRUST_STAFF` + `permissions` column, synchronize `nginx.conf` CSP headers with `vercel.json`, and restrict `img-src` / `unsafe-inline` where feasible (e.g. nonce/hash styles or explicit image host allowlist including `*.supabase.co`).

---

### Finding 11 — Public Signups Lack Bot Protection (Verified Spam Account) & Error Messages May Expose DB Details
- **Severity:** **Medium** (Bot signup) / **Low** (Error disclosure)
- **Affected Files & Line Numbers:**
  - `frontend/src/services/authService.js` lines `97-133` (`registerWithSupabase`)
  - `frontend/api/_lib/serverContext.js` lines `104-110` (`sendError` passes `err?.message` to HTTP 500 JSON responses)
  - `backend/src/main/java/com/ngoplatform/security/RateLimitingFilter.java` lines `32-33`, `107-119` (`trust-proxy=false` by default; `X-Forwarded-For` header spoofing risk if misconfigured behind non-stripping proxy)
- **Evidence:** Automated spam signup (`j.kjgar.torre.s.bl.ak.e@gmail.com` / `ofhRiLFPNhObSqVnDDqbX`) succeeded in Supabase Auth on `2026-12-11` (`email_verified = false`, never signed in). Meanwhile `sendError` returns raw `err.message` on `500` errors, which can surface PostgreSQL constraint/column details if an unexpected query error occurs.
- **Recommended Fix:** Enable Supabase Auth Turnstile/hCaptcha + Require Email Confirmation before `public.users` activation; sanitize `500` messages in `sendError()` (`status >= 500 ? 'Internal server error.' : err.message`).

---

## 4. Potential Risks & Informational Checks (Positive Controls + Residual Risks)

| Area | Observation | Classification |
| :--- | :--- | :--- |
| **Razorpay Mode** | Checkout (`thisaigal.org` & `.env`) currently uses `rzp_test_...` credentials (`200 netbanking` confirmed on `pay_UD2AsBTAUzeCKd`), preventing live GPay QR payments until Live Mode keys are set. | **Informational** |
| **Payment Signature & Amount Verification** | Both `frontend/api/v1/payments/verify.js` (`lines 59-86`) and `PaymentService.java` (`lines 110-150`) verify HMAC-SHA256 in constant time, cross-check Razorpay `/payments/{id}` status (`captured`), amount in paise, `INR` currency, `order_id`, and `gateway_payment_id` uniqueness. | **Verified Control** |
| **Signup Role Tampering** | `handle_supabase_auth_user` (`supabase-schema.sql:433-436`) and `SupabaseUserSyncService` (`line 145`) reject self-assigned `SUPER_ADMIN`/`TRUST_STAFF` metadata and coerce public signups strictly to `DONOR` or `ASSISTANCE_APPLICANT`. | **Verified Control** |
| **Git & Secret Hygiene** | `.gitignore` and `frontend/.gitignore` exclude `.env`, `.env.*`, and `.env.local`; no live service keys or DB passwords are tracked in `HEAD` (`git ls-files`). | **Verified Control** |
| **Assistance Request Lookup** | Anonymous tracking uses `SECURITY DEFINER` RPC `lookup_assistance_request` (`supabase-schema.sql:897-960`) returning masked contact strings (`ab***@domain`). | **Verified Control** |
| **Token Storage (`localStorage`)** | Supabase Auth session (`ngo_supabase_auth`) and user metadata (`ngo_jwt`, `ngo_user`) reside in browser `localStorage`, making strict XSS prevention & CSP mandatory to prevent session theft. | **Potential Risk (Medium)** |
| **Direct Client File Upload & External URLs** | `ImageInput.jsx` / `uploadAdminImage` restricts file types to JPEG/PNG/WEBP `<= 5 MB` (backed by `ngo-media` bucket policy), while manual URL fields permit any `https://` URL (`sanitizeImageUrl`) which could act as a tracking pixel / external dependency. | **Potential Risk (Low)** |

---

## 5. Payment Lifecycle Security Summary (Sandbox Inspection)

- **Order Creation (`POST /api/v1/payments/create`):** Backend computes `amountPaise = Math.round(amount * 100)` from DB row and creates Razorpay order (`currency: INR`). *(Needs `checkoutToken` to fix Finding #3 IDOR.)*
- **Client Checkout (`DonationForm.jsx`):** Uses sanitized `prefill.contact`; server does not trust frontend success alone.
- **Signature & Capture Verification (`POST /api/v1/payments/verify`):** Constant-time HMAC-SHA256 verification (`gatewayOrderId|gatewayPaymentId`) + server-to-server `GET /v1/payments/{id}` verification confirming `status === 'captured'`, exact paise amount, `INR`, and matching `order_id`, plus `gateway_payment_id` uniqueness duplicate-payment block.
- **Webhooks (`POST /api/v1/payments/webhook`):** Enforces `x-razorpay-signature` HMAC verification, **but does not yet update DB status or store processed webhook event IDs (Finding #6).**
- **Refund & Status Modification (`api/v1/admin/donations.js`):** Restricted to authenticated `SUPER_ADMIN` / `DONATIONS` staff (`DONATION_MANAGER`) via `requireAuthorizedAdmin`.

---

## 6. Automated Test & Build Verification (Read-Only)

| Check | Command | Observed Result |
| :--- | :--- | :--- |
| **Backend Unit & Security Tests** | `mvn -o test` (`H:\NGO-PLATFORM\backend`) | **Passed:** `Tests run: 18, Failures: 0, Errors: 0, Skipped: 0` (`AdminReportControllerTest`: 1, `NgoPlatformApplicationTests`: 1, `RazorpayGatewayTest`: 2, `SecurityHardeningTests`: 10, `SupabaseAdminInvitationServiceTest`: 2, `SupabaseAuthTests`: 2) |
| **Frontend Production Build** | `npm run build` (`H:\NGO-PLATFORM\frontend`) | **Passed:** `✓ 199 modules transformed` (`dist/assets/index-CievaKQN.js`) |
| **Dependency Vulnerability Scan** | `npm audit --json` (`H:\NGO-PLATFORM\frontend`) | **4 vulnerabilities:** `1 critical` (`vite`), `1 high` (`react-router`), `2 moderate` (`esbuild`, `react-router-dom`) |

---

## 7. Phase 6 — Proposed Remediation Plan (Awaiting Your Approval)

No application files or production records were altered during this audit. Upon your approval, I will create a separate branch (e.g. `security/hardening-audit`) and apply fixes in priority order without disrupting donations or existing dashboards:

1. **Immediate Live DB Cleanup (User-Approved SQL / Admin Action):** Deactivate/remove legacy seeded `id = 1` (`admin@ngoplatform.org`) in `public.users` and delete spam row `id = 6` (`TC-APP-2026-6FED99`).
2. **Close Critical/High Auth & API Holes:**
   - Gate `InitialAdminBootstrapController` behind disabled-by-default flag + constant-time `X-Bootstrap-Token` and remove email leak from `/status`.
   - Stop linking `donor_user_id`/`unique_id` by unauthenticated `donorEmail` in `api/v1/donations/index.js`.
   - Add signed `checkoutToken` validation + masked PII on `POST /api/v1/payments/create`.
   - Harden `is_jwt_email_verified()` in `supabase-schema.sql` to avoid trusting `user_metadata`.
3. **Payment Webhook & Atomic Totals:** Implement idempotent `payment.captured` / `order.paid` persistence in `webhook.js` & `PaymentController` + atomic `campaigns.raised_amount` SQL increment.
4. **Rate Limiting, Audit Logging & Headers:** Add rate-limiting protection on Vercel `/api/v1/*`, centralize server-side audit logging (`audit_logs`), sanitize HTTP `500` error messages in `sendError()`, and align `deployment/nginx.conf` CSP with `vercel.json`.
5. **Dependencies & Regression Testing:** Upgrade `react-router-dom` & `vite`, re-run `mvn test`, `npm audit`, `npm run build`, and sandbox checkout end-to-end verification before deployment.
