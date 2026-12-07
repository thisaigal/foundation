import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import { generateRandomHex, validateEmail, validatePhone } from '../../utils/security';

const PRESET_AMOUNTS = [500, 1000, 2500, 5000, 10000];

export default function DonationForm({ preselectedProgrammeId = '', preselectedCampaignId = '' }) {
  const { user, programmes, campaigns, loginWithBackend, createDonationOrder, verifyDonationPayment } = useAuth();
  const isDonorLoggedIn = user?.role === ROLES.DONOR;

  const [checkoutMode, setCheckoutMode] = useState(isDonorLoggedIn ? 'account' : 'guest');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [form, setForm] = useState({
    donorName: user?.fullName || '',
    donorEmail: user?.email || '',
    donorPhone: user?.phone || '',
    amount: 1000,
    frequency: 'ONE_TIME',
    purpose: 'General Humanitarian Support',
    programmeId: preselectedProgrammeId,
    campaignId: preselectedCampaignId,
    anonymousPublic: false
  });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);
  const [verifiedReceipt, setVerifiedReceipt] = useState(null);

  useEffect(() => {
    if (isDonorLoggedIn) {
      setCheckoutMode('account');
      setForm((prev) => ({
        ...prev,
        donorName: prev.donorName || user.fullName || '',
        donorEmail: prev.donorEmail || user.email || '',
        donorPhone: prev.donorPhone || user.phone || ''
      }));
    }
  }, [isDonorLoggedIn, user]);

  const handleInlineLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!validateEmail(loginEmail) || !loginPassword) {
      setLoginError('Enter your registered email and password.');
      return;
    }
    setLoggingIn(true);
    try {
      const signedIn = await loginWithBackend(loginEmail, loginPassword);
      setForm((prev) => ({
        ...prev,
        donorName: signedIn.fullName || prev.donorName,
        donorEmail: signedIn.email || prev.donorEmail,
        donorPhone: signedIn.phone || prev.donorPhone
      }));
      setCheckoutMode('account');
      setLoginPassword('');
    } catch (err) {
      setLoginError(err.message || 'Sign in failed.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    if (form.donorName.trim().length < 2) {
      setStatus({ type: 'danger', message: 'Please enter the donor full name.' });
      return;
    }
    if (!validateEmail(form.donorEmail)) {
      setStatus({ type: 'danger', message: 'Please enter a valid email address for your receipt.' });
      return;
    }
    if (!validatePhone(form.donorPhone)) {
      setStatus({ type: 'danger', message: 'Please enter a valid 10–15 digit phone number. The foundation requires donor contact details.' });
      return;
    }
    if (Number(form.amount) < 1) {
      setStatus({ type: 'danger', message: 'Please enter a valid donation amount (minimum ₹1).' });
      return;
    }

    setLoading(true);
    try {
      const { record } = await createDonationOrder(form);
      setPendingOrder(record);
      setVerifiedReceipt(null);
      setStatus({
        type: 'info',
        message: `Order ${record.gatewayOrderId} created with status PENDING. Confirm via the payment gateway below to verify and issue your 80G receipt.`
      });
    } catch (err) {
      setStatus({ type: 'danger', message: err.message || 'Could not initiate donation order.' });
    } finally {
      setLoading(false);
    }
  };

  const handleGatewayConfirm = async () => {
    if (!pendingOrder) return;
    setLoading(true);
    setStatus({ type: '', message: '' });
    try {
      const paymentId = pendingOrder.lastGatewayPaymentId || `PAY-GW-${generateRandomHex(4).toUpperCase()}`;
      const verified = await verifyDonationPayment({
        donationId: pendingOrder.id,
        gatewayOrderId: pendingOrder.gatewayOrderId,
        gatewayPaymentId: paymentId,
        signature: pendingOrder.gatewayToken || ''
      });
      setVerifiedReceipt(verified);
      setPendingOrder(null);
      setStatus({
        type: 'success',
        message: `Payment verified by gateway (${verified.gatewayPaymentId}). Official 80G receipt ${verified.receiptNumber} issued.`
      });
    } catch (err) {
      setStatus({ type: 'danger', message: err.message || 'Gateway verification failed.' });
    } finally {
      setLoading(false);
    }
  };

  if (verifiedReceipt) {
    return (
      <div className="card ngo-card p-4 p-md-5">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <span className="section-eyebrow">Gateway Verified Contribution</span>
            <h3 className="fw-bold text-success mb-1">Thank You for Your Donation</h3>
          </div>
          <span className="badge bg-success">SUCCESS · 80G ELIGIBLE</span>
        </div>
        <div className="p-3 bg-light rounded border mb-4 small d-grid gap-1">
          <div><strong>Unique Donor ID:</strong> <code className="fs-6">{verifiedReceipt.donorUniqueId || '—'}</code> <span className="text-muted">(save this ID for payment or receipt queries)</span></div>
          <div><strong>Receipt Number:</strong> {verifiedReceipt.receiptNumber}</div>
          <div><strong>Donation Reference:</strong> {verifiedReceipt.id}</div>
          <div><strong>Gateway Payment ID:</strong> {verifiedReceipt.gatewayPaymentId}</div>
          <div><strong>Donor Contact Recorded:</strong> {verifiedReceipt.donorName} · {verifiedReceipt.donorPhone}</div>
          <div><strong>Amount:</strong> ₹{Number(verifiedReceipt.amount).toLocaleString('en-IN')} ({verifiedReceipt.frequency === 'MONTHLY' ? 'Monthly' : 'One-Time'})</div>
          <div><strong>Public Supporter Display:</strong> {verifiedReceipt.anonymousPublic ? 'Anonymous Supporter' : verifiedReceipt.donorName}</div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-ngo-primary"
            onClick={() => {
              setVerifiedReceipt(null);
              setStatus({ type: '', message: '' });
            }}
          >
            Make Another Donation
          </button>
          {isDonorLoggedIn ? (
            <Link to="/donor/dashboard" className="btn btn-outline-primary">View Donor Dashboard &amp; Receipts</Link>
          ) : (
            <Link to="/register/donor" className="btn btn-outline-primary">Create Optional Donor Account</Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="card ngo-card p-4">
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
        <div>
          <span className="section-eyebrow">Simple &amp; Transparent Checkout</span>
          <h4 className="fw-bold text-ngo-primary mb-0">Make a Verified Contribution</h4>
        </div>
        {isDonorLoggedIn && (
          <span className="badge bg-ngo-secondary">Signed in: {user.fullName}</span>
        )}
      </div>

      {!isDonorLoggedIn && (
        <div className="p-3 rounded-3 bg-light border mb-4">
          <div className="small fw-semibold text-ngo-primary mb-2">
            No account required for one-time donations. Choose how you would like to proceed:
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className={`btn btn-sm ${checkoutMode === 'guest' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
              onClick={() => setCheckoutMode('guest')}
            >
              Continue as Guest
            </button>
            <button
              type="button"
              className={`btn btn-sm ${checkoutMode === 'login' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
              onClick={() => setCheckoutMode('login')}
            >
              Login to Your Account
            </button>
            <Link to="/register/donor?redirect=/donate" className="btn btn-outline-primary btn-sm">
              Optional Donor Signup
            </Link>
          </div>

          {checkoutMode === 'login' && (
            <form className="row g-2 mt-3 pt-3 border-top" onSubmit={handleInlineLogin} noValidate>
              {loginError && <div className="col-12"><div className="alert alert-danger py-2 small mb-1">{loginError}</div></div>}
              <div className="col-md-5">
                <input
                  type="email"
                  className="form-control form-control-sm"
                  placeholder="Donor Email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
              </div>
              <div className="col-md-4">
                <input
                  type="password"
                  className="form-control form-control-sm"
                  placeholder="Password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>
              <div className="col-md-3">
                <button type="submit" className="btn btn-ngo-teal btn-sm w-100" disabled={loggingIn}>
                  {loggingIn ? 'Signing in...' : 'Sign In'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {status.message && <div className={`alert alert-${status.type} small`} role="alert">{status.message}</div>}

      {pendingOrder ? (
        <div className="p-4 rounded-3 border bg-light">
          <span className="section-eyebrow">Step 2 · Payment Gateway Verification</span>
          <h5 className="fw-bold text-ngo-primary mt-1 mb-2">Order {pendingOrder.gatewayOrderId} — Pending Verification</h5>
          <p className="small text-muted mb-3">
            Donations are never marked successful on form submission alone. Confirm payment through the trusted gateway to verify signature, prevent duplicates, and issue your 80G receipt.
          </p>
          <div className="small mb-3 d-grid gap-1">
            <div><strong>Unique Donor ID:</strong> <code>{pendingOrder.donorUniqueId || '—'}</code></div>
            <div><strong>Donor:</strong> {pendingOrder.donorName} ({pendingOrder.donorEmail} · {pendingOrder.donorPhone})</div>
            <div><strong>Amount:</strong> ₹{Number(pendingOrder.amount).toLocaleString('en-IN')}</div>
            <div><strong>Current Status:</strong> <span className="badge bg-warning text-dark">PENDING</span></div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-ngo-teal" onClick={handleGatewayConfirm} disabled={loading}>
              {loading ? 'Verifying Signature...' : 'Complete Gateway Payment & Verify'}
            </button>
            <Link to="/donate/failure" className="btn btn-outline-danger">
              Cancel Payment
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label fw-semibold">Donation Frequency</label>
            <div className="btn-group w-100">
              {['ONE_TIME', 'MONTHLY'].map((freq) => (
                <button
                  key={freq}
                  type="button"
                  className={`btn ${form.frequency === freq ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setForm({ ...form, frequency: freq })}
                >
                  {freq === 'ONE_TIME' ? 'One-Time Gift' : 'Monthly Giving'}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">Select Amount (₹)</label>
            <div className="d-flex flex-wrap gap-2 mb-2">
              {PRESET_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className={`btn btn-sm ${Number(form.amount) === amt ? 'btn-ngo-teal' : 'btn-outline-secondary'}`}
                  onClick={() => setForm({ ...form, amount: amt })}
                >
                  ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="1"
              className="form-control"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="Custom amount"
              required
            />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold">Sponsor a Programme (Optional)</label>
              <select className="form-select" value={form.programmeId} onChange={(e) => setForm({ ...form, programmeId: e.target.value })}>
                <option value="">General Fund</option>
                {programmes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Support a Campaign (Optional)</label>
              <select className="form-select" value={form.campaignId} onChange={(e) => setForm({ ...form, campaignId: e.target.value })}>
                <option value="">Any Active Campaign</option>
                {campaigns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-4">
              <label className="form-label fw-semibold">Full Name *</label>
              <input className="form-control" required value={form.donorName} onChange={(e) => setForm({ ...form, donorName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Email (for receipt) *</label>
              <input type="email" className="form-control" required value={form.donorEmail} onChange={(e) => setForm({ ...form, donorEmail: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Phone Number *</label>
              <input type="tel" className="form-control" required placeholder="10–15 digit phone" value={form.donorPhone} onChange={(e) => setForm({ ...form, donorPhone: e.target.value })} />
            </div>
          </div>

          <div className="form-check mb-3">
            <input
              id="anonymousDonationCheck"
              type="checkbox"
              className="form-check-input"
              checked={form.anonymousPublic}
              onChange={(e) => setForm({ ...form, anonymousPublic: e.target.checked })}
            />
            <label htmlFor="anonymousDonationCheck" className="form-check-label small">
              Make this an <strong>anonymous public donation</strong> (your name stays hidden on public supporter lists, while your name, email, and phone remain securely recorded with the foundation for verification and 80G receipts).
            </label>
          </div>

          <button type="submit" className="btn btn-ngo-teal btn-lg w-100" disabled={loading}>
            {loading ? 'Creating Payment Order...' : 'Proceed to Verified Payment'}
          </button>
        </form>
      )}
    </div>
  );
}
