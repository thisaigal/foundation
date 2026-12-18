---
name: trust-security-audit
description: Performs a comprehensive, safe production-readiness security audit of a deployed NGO donation website, including React frontend, Spring Boot backend, MySQL or Supabase database, authentication, admin roles, APIs, payment gateway, secrets, and deployment configuration. Use when investigating unauthorized admin access, vulnerabilities, payment security, or security hardening.
---

# Trust Website Security Audit Skill

## Objective

Act as a senior application security engineer and conduct
a comprehensive security audit of this NGO trust website.

The website is already deployed and has working authentication,
admin dashboards, database connectivity and payment integration.

The highest priority is investigating suspected unauthorized
Support Admin access.

## 1. Strict Safety Rules

- Never break the running application.
- Never modify production data.
- Never delete users, donations, orders or database records.
- Never run destructive SQL queries.
- Never test with real payments.
- Never expose passwords, API keys, tokens or secrets.
- Never change production environment variables.
- Never deploy changes without explicit approval.
- Never disable existing working functionality.
- Do not perform aggressive load tests or denial-of-service tests.
- Do not attack third-party services.
- Use local development, staging and payment sandbox environments.

First perform a READ-ONLY audit.

## 2. Project Architecture Discovery

Identify:
- Frontend framework and routing.
- Backend framework and API architecture.
- Database and database policies.
- Authentication provider.
- Authorization and role-management logic.
- Admin and Support Admin dashboards.
- Payment gateway and webhook implementation.
- Hosting and deployment configuration.
- Environment variables and secret-management practices.

Understand the complete application before modifying anything.

## 3. Critical Admin Security Audit

Investigate:

- Unauthorized admin account creation.
- Unauthorized Support Admin registration.
- Privilege escalation from normal user to admin.
- Role manipulation through frontend requests.
- Missing backend authorization checks.
- Insecure admin API endpoints.
- Default or hardcoded admin credentials.
- Weak password policies.
- Session hijacking and token misuse.
- JWT signature, expiry and validation.
- Refresh-token security.
- Password reset vulnerabilities.
- Account enumeration.
- Brute-force protection and rate limiting.
- Admin account creation and role-change audit logs.

Verify that:
- Only authorized administrators can create privileged accounts.
- Normal users cannot assign themselves admin roles.
- Frontend role restrictions are also enforced on the backend.
- Every sensitive endpoint verifies identity and permissions.
- Support Admin permissions are restricted to their intended duties.

## 4. Authentication and Authorization

Check:
- Registration and login.
- Password hashing.
- Session expiration.
- Logout and session invalidation.
- JWT storage and validation.
- CORS configuration.
- CSRF protection where applicable.
- IDOR vulnerabilities.
- Broken access control.
- Horizontal and vertical privilege escalation.
- Secure password reset workflows.

Test normal user, volunteer, donor, Support Admin and Super Admin permissions separately.

## 5. Payment Security Audit

Inspect the entire payment lifecycle.

For Razorpay or the actual payment provider used:

- Order creation must happen on the backend.
- Verify payment signatures on the backend.
- Never trust frontend payment-success responses.
- Validate payment amount and currency.
- Verify order ID and payment ID association.
- Prevent duplicate donation processing.
- Check webhook signature verification.
- Handle webhook retries and idempotency.
- Prevent unauthorized donation-record modification.
- Check refund and payment-status permissions.
- Ensure sensitive payment information is not logged.

Use sandbox transactions only.

Do not initiate any real payment.

## 6. Database Security

Inspect:
- Database credentials and access permissions.
- Publicly exposed database access.
- SQL injection.
- Supabase Row Level Security, if applicable.
- User table permissions.
- Admin role storage and modification.
- Donation and payment record access.
- Sensitive personal information exposure.
- Database backup and recovery configuration.

Use read-only database inspection wherever possible.

Never display real user passwords or sensitive personal data.

## 7. Frontend and Backend Vulnerabilities

Check:
- SQL injection.
- XSS.
- CSRF.
- SSRF.
- Insecure file uploads.
- Path traversal.
- Open redirects.
- Security misconfiguration.
- Dependency vulnerabilities.
- Information disclosure.
- Sensitive data exposure.
- Missing security headers.
- API rate limiting.
- Excessive error details.
- Insecure logging.

Review OWASP Top 10 and OWASP API Security risks.

## 8. Deployment Security

Inspect:
- Production environment configuration.
- Exposed .env files.
- GitHub secret exposure.
- API keys committed to Git.
- Debug mode.
- Public admin routes.
- HTTPS and secure cookies.
- CORS allowlist.
- Server security headers.
- Database connection security.
- Deployment logs.
- Dependency versions.

Do not print secrets in the report.

## 9. Application Stability

Security changes must not break:

- Existing registration and login.
- User dashboard.
- Admin dashboard.
- Support Admin dashboard.
- Volunteer registration.
- Beneficiary registration.
- Donation creation.
- Payment checkout.
- Payment verification.
- Donation history.
- Existing API integrations.

Run appropriate automated tests and production builds in a safe environment.

## 10. Reporting

Generate SECURITY_AUDIT_REPORT.md.

For every finding include:

- Vulnerability name.
- Severity: Critical / High / Medium / Low / Informational.
- Affected file and line number.
- Root cause.
- Evidence and safe reproduction steps.
- Potential impact.
- Recommended fix.
- Verification test.
- Production risk.

Separate confirmed vulnerabilities from potential risks.

## 11. Remediation

Do not automatically modify files during the initial audit.

First provide the complete findings report.

After approval:
- Create a separate Git branch.
- Fix critical issues first.
- Preserve existing application functionality.
- Add regression tests.
- Run backend tests.
- Run frontend tests.
- Run production builds.
- Verify payment sandbox integration.
- Prepare a deployment checklist.

Never claim a vulnerability is fixed without verification.

## Final Goal

Deliver a comprehensive security assessment of the
entire NGO trust website and make it production-ready
without disrupting existing functionality or payments.
