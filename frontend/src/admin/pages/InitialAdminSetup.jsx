import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';

export default function InitialAdminSetup() {
  const [status, setStatus] = useState(null);
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminService.getInitialAdminBootstrapStatus()
      .then((result) => {
        if (active) setStatus(result);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || err.message || 'Unable to check administrator setup.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (fullName.trim().length < 2) {
      setError('Enter the administrator’s full name.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await adminService.inviteInitialAdmin({ fullName: fullName.trim() });
      setMessage(result.message || 'Invitation sent. Check the configured administrator email.');
      setStatus({ enabled: false, email: '', message: 'Initial administrator setup has been completed.' });
      setFullName('');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to send the initial invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container py-5" style={{ maxWidth: '520px' }}>
      <div className="card ngo-card p-4 p-md-5 shadow">
        <span className="section-eyebrow text-center mb-1">Secure first-time setup</span>
        <h1 className="h3 fw-bold text-ngo-primary text-center mb-2">Invite the Initial Super Admin</h1>
        <p className="small text-muted text-center mb-4">
          The invitation is sent only to the backend-configured address. The recipient sets their password through Supabase.
        </p>

        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
        {message && <div className="alert alert-success py-2 small" role="status">{message}</div>}
        {loading && <div className="text-muted text-center py-3">Checking setup status…</div>}

        {!loading && status?.enabled && (
          <form onSubmit={handleSubmit} noValidate>
            <div className="alert alert-info small" role="status">
              Invitation will be sent to <strong>{status.email}</strong>.
            </div>
            <label htmlFor="initial-admin-name" className="form-label fw-semibold">Full name</label>
            <input
              id="initial-admin-name"
              className="form-control mb-3"
              autoComplete="name"
              required
              maxLength={120}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
            <button type="submit" className="btn btn-ngo-primary w-100" disabled={submitting}>
              {submitting ? 'Sending invitation…' : 'Send secure invitation'}
            </button>
          </form>
        )}

        {!loading && status && !status.enabled && !message && (
          <div className="alert alert-warning small" role="status">{status.message}</div>
        )}

        <div className="text-center small mt-4">
          <Link to="/admin/login">Return to administrator sign-in</Link>
        </div>
      </div>
    </main>
  );
}
