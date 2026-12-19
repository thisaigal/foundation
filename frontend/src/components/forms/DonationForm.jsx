import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import { validateEmail, validatePhone } from '../../utils/security';

const PRESET_AMOUNTS = [500, 1000, 2500, 5000, 10000];
const RAZORPAY_SCRIPT_ID = 'razorpay-checkout-script';

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);

  return new Promise((resolve, reject) => {
    let script = document.getElementById(RAZORPAY_SCRIPT_ID);
    const handleLoad = () => {
      if (window.Razorpay) {
        resolve(window.Razorpay);
      } else {
        reject(new Error('Razorpay Checkout could not be loaded. Please try again.'));
      }
    };
    const handleError = () => {
      script?.remove();
      reject(new Error('Razorpay Checkout could not be loaded. Check your connection and try again.'));
    };

    if (!script) {
      script = document.createElement('script');
      script.id = RAZORPAY_SCRIPT_ID;
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
    }

    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });
    if (!script.isConnected) document.body.appendChild(script);
  });
}

export default function DonationForm({ preselectedProgrammeId = '', preselectedCampaignId = '' }) {
  const { user, programmes, campaigns, loginWithBackend, createDonationOrder, verifyDonationPayment } = useAuth();
  const isDonorLoggedIn = user?.role === ROLES.DONOR;
  const isSignedInUser = Boolean(user?.email);
  const userIdentityKey = user ? `${user.id || ''}:${user.email || ''}` : 'guest';

  const [checkoutMode, setCheckoutMode] = useState(isSignedInUser ? 'account' : 'guest');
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
  const [checkoutReady, setCheckoutReady] = useState(Boolean(window.Razorpay));
  const [checkoutError, setCheckoutError] = useState('');

  useEffect(() => {
    setPendingOrder(null);
    setVerifiedReceipt(null);
    setStatus({ type: '', message: '' });

    if (isSignedInUser) {
      setCheckoutMode('account');
      setForm((prev) => ({
        ...prev,
        donorName: user.fullName || '',
        donorEmail: user.email || '',
        donorPhone: user.phone || ''
      }));
    } else {
      setCheckoutMode('guest');
      setForm((prev) => ({
        ...prev,
        donorName: '',
        donorEmail: '',
        donorPhone: ''
      }));
    }
  }, [userIdentityKey]);

  useEffect(() => {
    let active = true;
    loadRazorpayCheckout()
      .then(() => {
        if (active) {
          setCheckoutReady(true);
          setCheckoutError('');
        }
      })
      .catch((err) => {
        if (active) setCheckoutError(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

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
    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) < 1) {
      setStatus({ type: 'danger', message: 'Please enter a valid donation amount (minimum ₹1).' });
      return;
    }

    setLoading(true);
    try {
      const selectedCampaign = campaigns.find((c) => String(c.id) === String(form.campaignId));
      const selectedProgramme = programmes.find((p) => String(p.id) === String(form.programmeId));
      const resolvedPurpose = selectedCampaign?.title
        || selectedProgramme?.title
        || form.purpose
        || 'General Humanitarian Support';

      const { record } = await createDonationOrder({
        ...form,
        purpose: resolvedPurpose
      });
      setPendingOrder(record);
      setVerifiedReceipt(null);
      setStatus({
        type: 'info',
        message: `Razorpay order ${record.gatewayOrderId} is ready. Complete checkout to record your donation.`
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
      if (!pendingOrder.gatewayKeyId || !pendingOrder.gatewayAmount || !pendingOrder.gatewayOrderId) {
        throw new Error('Secure payment is not configured for this order. Please contact support.');
      }
      const Razorpay = await loadRazorpayCheckout();
      const checkout = new Razorpay({
        key: pendingOrder.gatewayKeyId,
        amount: pendingOrder.gatewayAmount,
        currency: pendingOrder.gatewayCurrency,
        order_id: pendingOrder.gatewayOrderId,
        name: 'ThisaiGal Foundation',
        description: `One-time donation of ₹${Number(pendingOrder.amount).toLocaleString('en-IN')}`,
        prefill: {
          name: pendingOrder.donorName,
          email: pendingOrder.donorEmail,
          contact: String(pendingOrder.donorPhone || '').replace(/[^\d+]/g, '')
        },
        notes: { donation_id: String(pendingOrder.id) },
        theme: { color: '#087f8c' },
        modal: {
          ondismiss: () => {
            setLoading(false);
            setStatus({ type: 'info', message: 'Checkout closed. Your donation remains pending; you can safely retry payment.' });
          }
        },
        handler: async (response) => {
          setLoading(true);
          setStatus({ type: 'info', message: 'Payment received. Verifying securely with the server…' });
          try {
            const verified = await verifyDonationPayment({
              donationId: pendingOrder.id,
              gatewayOrderId: response.razorpay_order_id,
              gatewayPaymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              orderRecord: pendingOrder
            });
            setVerifiedReceipt(verified);
            setPendingOrder(null);
            setStatus({
              type: 'success',
              message: `Payment verified (${verified.gatewayPaymentId}). Your donation has been recorded.`
            });
          } catch (err) {
            setStatus({
              type: 'danger',
              message: err.message || 'Payment was not verified. Your donation remains pending; contact support before retrying.'
            });
          } finally {
            setLoading(false);
          }
        }
      });
      checkout.on('payment.failed', (event) => {
        setLoading(false);
        setStatus({
          type: 'danger',
          message: event?.error?.description || 'Payment could not be completed. Your donation remains pending.'
        });
      });
      checkout.open();
      setLoading(false);
    } catch (err) {
      setStatus({ type: 'danger', message: err.message || 'Gateway verification failed.' });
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
          <span className="badge bg-success">PAYMENT VERIFIED</span>
        </div>
        <div className="p-3 bg-light rounded border mb-4 small d-grid gap-1">
          <div><strong>Unique Donor ID:</strong> <code className="fs-6">{verifiedReceipt.donorUniqueId || '—'}</code> <span className="text-muted">(save this ID for payment or receipt queries)</span></div>
          <div><strong>Donation Reference:</strong> {verifiedReceipt.id}</div>
          <div><strong>Razorpay Payment ID:</strong> {verifiedReceipt.gatewayPaymentId}</div>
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
        {isSignedInUser && (
          <span className="badge bg-ngo-secondary">Signed in: {user.fullName}</span>
        )}
      </div>

      {!isSignedInUser && (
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

      {status.message && <div className={`alert alert-${status.type} small`} role="alert" aria-live="polite">{status.message}</div>}

      {pendingOrder ? (
        <div className="p-4 rounded-3 border bg-light">
          <span className="section-eyebrow">Step 2 · Secure Razorpay Checkout</span>
          <h5 className="fw-bold text-ngo-primary mt-1 mb-2">Order {pendingOrder.gatewayOrderId} — Pending Verification</h5>
          <p className="small text-muted mb-3">
            Complete your one-time payment in Razorpay Checkout. The donation is recorded only after the server verifies the captured payment.
          </p>
          {checkoutError && (
            <div className="alert alert-warning small" role="alert">
              {checkoutError} You can retry opening checkout.
            </div>
          )}
          <div className="small mb-3 d-grid gap-1">
            <div><strong>Unique Donor ID:</strong> <code>{pendingOrder.donorUniqueId || '—'}</code></div>
            <div><strong>Donor:</strong> {pendingOrder.donorName} ({pendingOrder.donorEmail} · {pendingOrder.donorPhone})</div>
            <div><strong>Amount:</strong> ₹{Number(pendingOrder.amount).toLocaleString('en-IN')}</div>
            <div><strong>Current Status:</strong> <span className="badge bg-warning text-dark">PENDING</span></div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ngo-teal"
              onClick={handleGatewayConfirm}
              disabled={loading || (!checkoutReady && !checkoutError)}
            >
              {loading ? 'Opening secure checkout…' : checkoutReady ? 'Pay securely with Razorpay' : 'Loading secure checkout…'}
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setPendingOrder(null)} disabled={loading}>
              Cancel and edit donation
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label fw-semibold">Donation type</label>
            <div className="form-control bg-light" aria-readonly="true">One-time donation</div>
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
              <select
                className="form-select"
                value={form.programmeId}
                onChange={(e) => {
                  const val = e.target.value;
                  const prog = programmes.find((p) => String(p.id) === String(val));
                  const camp = campaigns.find((c) => String(c.id) === String(form.campaignId));
                  setForm({
                    ...form,
                    programmeId: val,
                    purpose: camp?.title || prog?.title || 'General Humanitarian Support'
                  });
                }}
              >
                <option value="">General Fund</option>
                {programmes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Support a Campaign (Optional)</label>
              <select
                className="form-select"
                value={form.campaignId}
                onChange={(e) => {
                  const val = e.target.value;
                  const camp = campaigns.find((c) => String(c.id) === String(val));
                  const prog = programmes.find((p) => String(p.id) === String(form.programmeId));
                  setForm({
                    ...form,
                    campaignId: val,
                    purpose: camp?.title || prog?.title || 'General Humanitarian Support'
                  });
                }}
              >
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
              Make this an <strong>anonymous public donation</strong> (your name stays hidden on public supporter lists, while your name, email, and phone remain securely recorded with the foundation for verification and donation records).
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
