import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, getDefaultDashboardForRole, isAdminConsoleRole } from '../../utils/rbac';
import { validateEmail } from '../../utils/security';

export default function AdminLogin() {
  const { user, logout, loginWithBackend } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [switching, setSwitching] = useState(false);

  if (user) {
    const canEnterAdmin = isAdminConsoleRole(user.role);
    return (
      <div className="container py-5" style={{ maxWidth: '460px' }}>
        <div className="card ngo-card p-4 shadow text-center">
          <span className="section-eyebrow mb-1">Active Session</span>
          <h3 className="fw-bold text-ngo-primary mb-2">Already Signed In</h3>
          <p className="small text-muted mb-3">
            Signed in as <strong>{user.fullName || user.email}</strong>{' '}
            <span className="badge bg-light text-dark border ms-1">{ROLE_LABELS[user.role] || user.role}</span>
          </p>
          <div className="d-grid gap-2">
            <button
              type="button"
              className="btn btn-ngo-primary"
              onClick={() => navigate(canEnterAdmin ? '/admin' : getDefaultDashboardForRole(user.role), { replace: true })}
            >
              {canEnterAdmin ? 'Enter Admin Console' : 'Go to My Dashboard'}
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
              {switching ? 'Signing out...' : 'Sign Out & Switch Account'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateEmail(email)) {
      setError('Please enter a valid staff or administrator email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithBackend(email, password, { adminOnly: true });
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: '460px' }}>
      <form className="card ngo-card p-4 shadow" onSubmit={handleSubmit} noValidate>
        <span className="section-eyebrow text-center mb-1">Trust Staff &amp; Super Admin</span>
        <h3 className="fw-bold text-ngo-primary text-center mb-2">Admin Console Login</h3>
        <p className="small text-muted text-center mb-4">Mandatory Secure Login · Role-Based Access Control</p>
        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
        <div className="mb-3">
          <label htmlFor="admin-email" className="form-label fw-semibold">Staff / Admin Email</label>
          <input
            id="admin-email"
            type="email"
            className="form-control"
            autoComplete="username"
            required
            placeholder="staff-or-admin@ngoplatform.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="mb-3">
          <div className="d-flex justify-content-between align-items-center">
            <label htmlFor="admin-password" className="form-label fw-semibold">Password</label>
            <Link to="/forgot-password" className="small text-decoration-none">Forgot password?</Link>
          </div>
          <input
            id="admin-password"
            type="password"
            className="form-control"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-ngo-primary w-100" disabled={submitting}>
          {submitting ? 'Verifying...' : 'Sign In to Console'}
        </button>
        <div className="small text-muted text-center mt-3">
          Donor or Applicant? <Link to="/login" className="fw-semibold">Go to Public Sign In</Link>
        </div>
      </form>
    </div>
  );
}
