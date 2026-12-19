import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { ROLE_LABELS, ROLES, getDefaultDashboardForRole } from '../../utils/rbac';
import { isSafeInternalRedirect, validateEmailReason, validatePasswordStrength, validatePhone } from '../../utils/security';

function AlreadySignedInCard({ user, logout, navigate, defaultTitle = 'Already Signed In', emailConfirmed = false }) {
  const [switching, setSwitching] = useState(false);
  const target = getDefaultDashboardForRole(user?.role);

  return (
    <div className="container py-5" style={{ maxWidth: '480px' }}>
      <div className="card ngo-card p-4 p-md-5 shadow text-center">
        {emailConfirmed && (
          <div className="alert alert-success py-2 small mb-3" role="status">
            Your email has been confirmed! You can now open your account dashboard.
          </div>
        )}
        <span className="section-eyebrow mb-1">{emailConfirmed ? 'Email Verified' : 'Active Session'}</span>
        <h2 className="fw-bold text-ngo-primary mb-2">{emailConfirmed ? 'Account Confirmed' : defaultTitle}</h2>
        <p className="small text-muted mb-3">
          You are currently signed in as <strong>{user.fullName || user.email}</strong>{' '}
          <span className="badge bg-light text-dark border ms-1">{ROLE_LABELS[user.role] || user.role}</span>
        </p>
        {user.uniqueId && (
          <div className="small mb-3">
            Unique ID: <code className="fw-semibold">{user.uniqueId}</code>
          </div>
        )}
        <div className="d-grid gap-2">
          <button type="button" className="btn btn-ngo-primary" onClick={() => navigate(target, { replace: true })}>
            Open My Account Dashboard
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={switching}
            onClick={async () => {
              setSwitching(true);
              await logout();
              setSwitching(false);
            }}
          >
            {switching ? 'Signing out...' : 'Sign Out & Sign In Manually'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { user, logout, loginWithBackend } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirectTarget = params.get('redirect');
  const confirmedParam = params.get('confirmed') === '1';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [emailJustConfirmed, setEmailJustConfirmed] = useState(confirmedParam);
  const [confirmEmailTarget, setConfirmEmailTarget] = useState('');
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const hash = String(window.location.hash || '');
    const urlError = params.get('error_description');
    if (urlError) {
      setError(urlError.replace(/\+/g, ' '));
      return;
    }
    if (confirmedParam || hash.includes('type=signup')) {
      setEmailJustConfirmed(true);
      setNotice('Your email has been confirmed! Please sign in below with your email and password to open your account.');
    }
  }, [confirmedParam, params]);

  if (user) {
    return <AlreadySignedInCard user={user} logout={logout} navigate={navigate} emailConfirmed={emailJustConfirmed} />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setConfirmEmailTarget('');
    const cleanId = email.trim();
    const isUniqueId = /^TC-[A-Z]{3}-\d{4}-[A-Z0-9]+$/i.test(cleanId);
    if (!isUniqueId) {
      const emailErr = validateEmailReason(cleanId);
      if (emailErr) {
        setError('Please enter a real active email address or valid Unique ID (e.g. TC-DNR-2026-...).');
        return;
      }
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setSubmitting(true);
    try {
      const signedIn = await loginWithBackend(cleanId, password);
      const target = isSafeInternalRedirect(redirectTarget)
        ? redirectTarget
        : getDefaultDashboardForRole(signedIn.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
      if (err?.needsConfirmation || /confirm/i.test(String(err?.message || ''))) {
        setConfirmEmailTarget(err?.email || (isUniqueId ? '' : cleanId.toLowerCase()));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!confirmEmailTarget) return;
    setResending(true);
    setNotice('');
    try {
      const res = await authService.resendConfirmation(confirmEmailTarget);
      setNotice(res.message);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to resend confirmation email right now.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: '480px' }}>
      <form className="card ngo-card p-4 p-md-5 shadow" onSubmit={handleSubmit} noValidate>
        <span className="section-eyebrow text-center mb-1">TrustConnect Account</span>
        <h2 className="fw-bold text-ngo-primary text-center mb-2">Sign In</h2>
        <p className="small text-muted text-center mb-4">
          Access your Donor Dashboard, Applicant Tracking, or Staff Portal.
        </p>

        {notice && <div className="alert alert-success py-2 small" role="status">{notice}</div>}
        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            <div>{error}</div>
            {confirmEmailTarget && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm mt-2"
                disabled={resending}
                onClick={handleResendConfirmation}
              >
                {resending ? 'Sending link...' : `Resend confirmation email to ${confirmEmailTarget}`}
              </button>
            )}
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="login-email" className="form-label fw-semibold">Email Address or Unique ID</label>
          <input
            id="login-email"
            type="text"
            className="form-control"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.org or TC-DNR-2026-..."
          />
        </div>
        <div className="mb-3">
          <div className="d-flex justify-content-between align-items-center">
            <label htmlFor="login-password" className="form-label fw-semibold">Password</label>
            <Link to="/forgot-password" className="small text-decoration-none">Forgot password?</Link>
          </div>
          <input
            id="login-password"
            type="password"
            className="form-control"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-ngo-primary w-100" disabled={submitting}>
          {submitting ? 'Signing In...' : 'Sign In'}
        </button>

        <div className="text-center small text-muted mt-4 pt-3 border-top d-grid gap-2">
          <div>
            New supporter? <Link to="/register/donor" className="fw-semibold">Create Donor Account</Link> or{' '}
            <Link to="/donate" className="fw-semibold">Donate as Guest</Link>
          </div>
          <div>
            Need support? <Link to="/register/applicant" className="fw-semibold">Optional Applicant Registration</Link> ·{' '}
            <Link to="/track-request" className="fw-semibold">Check Request Status</Link>
          </div>
          <div>
            Trust Staff / Super Admin? <Link to="/admin/login" className="fw-semibold">Admin Portal Login</Link>
          </div>
        </div>
      </form>
    </div>
  );
}

export function DonorRegisterPage() {
  const { user, logout, registerAccount } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirectTarget = params.get('redirect');
  const [formStartedAt] = useState(() => Date.now());
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '', website: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <AlreadySignedInCard user={user} logout={logout} navigate={navigate} defaultTitle="Account Already Active" />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const emailErr = validateEmailReason(form.email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (!validatePhone(form.phone)) {
      setError('Please enter a valid 10–15 digit phone number. Phone number is mandatory.');
      return;
    }
    const pwdError = validatePasswordStrength(form.password);
    if (pwdError) {
      setError(pwdError);
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerAccount({ ...form, role: ROLES.DONOR, formStartedAt });
      if (res?.requiresEmailConfirmation || (!res?.token && res?.message)) {
        setNotice(res.message);
        return;
      }
      navigate(isSafeInternalRedirect(redirectTarget) ? redirectTarget : '/donor/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: '520px' }}>
      <form className="card ngo-card p-4 p-md-5 shadow" onSubmit={handleSubmit} noValidate>
        <span className="section-eyebrow text-center mb-1">Optional Donor Account</span>
        <h2 className="fw-bold text-ngo-primary text-center mb-2">Donor Registration</h2>
        <p className="small text-muted text-center mb-3">
          Create an optional account to view donation history, download 80G receipts, and track supported requests.
        </p>
        <div className="alert alert-light border small py-2 mb-3">
          Making a one-time gift? Registration is completely optional — you can{' '}
          <Link to="/donate" className="fw-semibold">Continue as Guest</Link>.
        </div>

        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
        {notice && (
          <div className="alert alert-success py-2 small" role="status">
            <div>{notice}</div>
            <div className="mt-2">
              <Link to="/login" className="btn btn-ngo-primary btn-sm">Go to Sign In &rarr;</Link>
            </div>
          </div>
        )}

        <div className="mb-3">
          <label className="form-label fw-semibold">Full Name *</label>
          <input className="form-control" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        </div>
        <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }}>
          <label>Website
            <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          </label>
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Email *</label>
            <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Phone Number *</label>
            <input type="tel" className="form-control" required placeholder="10–15 digit phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Password *</label>
            <input type="password" className="form-control" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Confirm Password *</label>
            <input type="password" className="form-control" required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
          </div>
        </div>
        <div className="small text-muted mb-3">Minimum 8 characters, including at least one letter and one number.</div>

        <button type="submit" className="btn btn-ngo-primary w-100" disabled={submitting}>
          {submitting ? 'Creating Account...' : 'Create Donor Account'}
        </button>

        <div className="text-center small text-muted mt-3">
          Already have an account? <Link to="/login" className="fw-semibold">Sign In</Link>
        </div>
      </form>
    </div>
  );
}

export function ApplicantRegisterPage() {
  const { user, logout, registerAccount } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [formStartedAt] = useState(() => Date.now());
  const [form, setForm] = useState({
    fullName: params.get('name') || '',
    email: params.get('email') || '',
    phone: params.get('phone') || '',
    password: '',
    confirmPassword: '',
    linkReference: params.get('ref') || '',
    linkContact: params.get('code') || '',
    website: ''
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <AlreadySignedInCard user={user} logout={logout} navigate={navigate} defaultTitle="Account Already Active" />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const emailErr = validateEmailReason(form.email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (!validatePhone(form.phone)) {
      setError('Please enter a valid 10–15 digit phone number.');
      return;
    }
    const pwdError = validatePasswordStrength(form.password);
    if (pwdError) {
      setError(pwdError);
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerAccount({ ...form, role: ROLES.ASSISTANCE_APPLICANT, formStartedAt });
      if (res?.requiresEmailConfirmation || (!res?.token && res?.message)) {
        setNotice(res.message);
        return;
      }
      navigate('/applicant/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: '540px' }}>
      <form className="card ngo-card p-4 p-md-5 shadow" onSubmit={handleSubmit} noValidate>
        <span className="section-eyebrow text-center mb-1">Optional Applicant Tracking Account</span>
        <h2 className="fw-bold text-ngo-primary text-center mb-2">Applicant Registration</h2>
        <p className="small text-muted text-center mb-3">
          Create an optional account to follow all your assistance requests in one place. You can also submit or track requests without an account.
        </p>

        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
        {notice && (
          <div className="alert alert-success py-2 small" role="status">
            <div>{notice}</div>
            <div className="mt-2">
              <Link to="/login" className="btn btn-ngo-primary btn-sm">Go to Sign In &rarr;</Link>
            </div>
          </div>
        )}

        <div className="mb-3">
          <label className="form-label fw-semibold">Full Name *</label>
          <input className="form-control" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        </div>
        <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }}>
          <label>Website
            <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          </label>
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Email *</label>
            <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Phone Number *</label>
            <input type="tel" className="form-control" required placeholder="10–15 digit phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Password *</label>
            <input type="password" className="form-control" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Confirm Password *</label>
            <input type="password" className="form-control" required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
          </div>
        </div>
        <div className="p-3 bg-light rounded border mb-3">
          <div className="small fw-semibold text-ngo-primary mb-2">Link an existing request (optional)</div>
          <div className="row g-2">
            <div className="col-sm-6">
              <input
                className="form-control form-control-sm"
                placeholder="Reference (e.g. TC-REQ-2026-...)"
                value={form.linkReference}
                onChange={(e) => setForm({ ...form, linkReference: e.target.value })}
              />
            </div>
            <div className="col-sm-6">
              <input
                className="form-control form-control-sm"
                placeholder="Verification code or phone"
                value={form.linkContact}
                onChange={(e) => setForm({ ...form, linkContact: e.target.value })}
              />
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-ngo-primary w-100" disabled={submitting}>
          {submitting ? 'Creating Account...' : 'Create Applicant Account'}
        </button>

        <div className="text-center small text-muted mt-3">
          Prefer not to register? <Link to="/track-request" className="fw-semibold">Track with Reference Number</Link>
        </div>
      </form>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const emailErr = validateEmailReason(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Unable to process reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: '460px' }}>
      <form className="card ngo-card p-4 p-md-5 shadow" onSubmit={handleSubmit} noValidate>
        <span className="section-eyebrow text-center mb-1">Account Recovery</span>
        <h2 className="fw-bold text-ngo-primary text-center mb-2">Forgot Password</h2>
        <p className="small text-muted text-center mb-4">
          Enter your registered email address to receive a secure, time-limited password reset token.
        </p>

        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
        {result && (
          <div className="alert alert-success small">
            <div>{result.message}</div>
            {import.meta.env.DEV && result.demoResetToken && (
              <div className="mt-2 pt-2 border-top">
                Dev reset token: <code>{result.demoResetToken}</code>{' '}
                <div className="mt-2">
                  <Link to={`/reset-password?token=${encodeURIComponent(result.demoResetToken)}`} className="btn btn-ngo-teal btn-sm">
                    Continue to Reset Password &rarr;
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="forgot-email" className="form-label fw-semibold">Registered Email</label>
          <input
            id="forgot-email"
            type="email"
            className="form-control"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.org"
          />
        </div>

        <button type="submit" className="btn btn-ngo-primary w-100" disabled={submitting}>
          {submitting ? 'Sending...' : 'Request Password Reset'}
        </button>

        <div className="text-center small text-muted mt-3">
          Remembered your password? <Link to="/login" className="fw-semibold">Back to Sign In</Link>
        </div>
      </form>
    </div>
  );
}

export function ResetPasswordPage() {
  const { resetPasswordWithToken, passwordRecoveryActive } = useAuth();
  const { token: pathToken } = useParams();
  const [params] = useSearchParams();
  const [token, setToken] = useState(pathToken || params.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!passwordRecoveryActive && !token.trim()) {
      setError('Please enter your password reset token.');
      return;
    }
    const pwdError = validatePasswordStrength(password);
    if (pwdError) {
      setError(pwdError);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await resetPasswordWithToken(passwordRecoveryActive ? 'SUPABASE_RECOVERY' : token, password);
      setSuccess(res.message || 'Password reset complete. You may now sign in.');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message || 'Invalid or expired reset token.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: '480px' }}>
      <form className="card ngo-card p-4 p-md-5 shadow" onSubmit={handleSubmit} noValidate>
        <span className="section-eyebrow text-center mb-1">Account Recovery</span>
        <h2 className="fw-bold text-ngo-primary text-center mb-2">Reset Password</h2>
        <p className="small text-muted text-center mb-4">
          Enter your reset token and choose a strong new password.
        </p>

        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
        {success && (
          <div className="alert alert-success small">
            <div>{success}</div>
            <div className="mt-2">
              <Link to="/login" className="btn btn-ngo-primary btn-sm">Go to Sign In &rarr;</Link>
            </div>
          </div>
        )}

        {!passwordRecoveryActive && (
          <div className="mb-3">
            <label className="form-label fw-semibold">Reset Token</label>
            <input className="form-control" required value={token} onChange={(e) => setToken(e.target.value)} placeholder="RST-..." />
          </div>
        )}
        <div className="mb-3">
          <label className="form-label fw-semibold">New Password</label>
          <input type="password" className="form-control" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Confirm New Password</label>
          <input type="password" className="form-control" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        </div>

        <button type="submit" className="btn btn-ngo-primary w-100" disabled={submitting}>
          {submitting ? 'Updating Password...' : 'Reset Password'}
        </button>
      </form>
    </div>
  );
}
