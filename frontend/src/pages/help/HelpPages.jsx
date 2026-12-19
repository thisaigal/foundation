import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import HelpRequestCard from '../../components/cards/HelpRequestCard';
import StatusBadge from '../../components/common/StatusBadge';
import { sanitizeImageUrl, validateEmail, validatePhone } from '../../utils/security';
import { supabaseDataService } from '../../services/supabaseDataService';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const CATEGORIES = [['all', 'All requests'], ['medical', 'Medical'], ['education', 'Education'], ['food', 'Food'], ['family', 'Family support'], ['emergency', 'Emergency'], ['completed', 'Completed']];

export function HelpRequests() {
  const { requests } = useAuth();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const visible = useMemo(() => requests.filter((request) => {
    const text = `${request.displayName} ${request.title} ${request.category} ${request.location}`.toLowerCase();
    const matchesQuery = text.includes(query.toLowerCase());
    const matchesCategory = category === 'all' || (category === 'completed' ? request.status === 'COMPLETED' : request.categoryKey === category);
    return matchesQuery && matchesCategory;
  }), [requests, query, category]);

  return (
    <div>
      <div className="page-hero bg-ngo-primary text-white">
        <div className="container">
          <span className="hero-kicker">Verified support opportunities</span>
          <h1>Help requests that need a community</h1>
          <p className="text-white-50 mb-0">Explore approved stories, see exactly what is needed, and choose how you would like to help.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="help-toolbar card ngo-card p-3 mb-4">
          <div className="row g-3 align-items-center">
            <div className="col-lg-5">
              <label className="visually-hidden" htmlFor="help-search">Search requests</label>
              <input id="help-search" className="form-control" placeholder="Search by name, category or location" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="col-lg-7">
              <div className="filter-pills" role="group" aria-label="Filter help requests">
                {CATEGORIES.map(([key, label]) => (
                  <button key={key} className={`filter-pill ${category === key ? 'active' : ''}`} onClick={() => setCategory(key)}>{label}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="d-flex justify-content-between align-items-end mb-4">
          <div>
            <span className="section-eyebrow">Open with care</span>
            <h2 className="fw-bold text-ngo-primary mb-1">Current requests</h2>
          </div>
          <span className="small text-muted">{visible.length} request{visible.length === 1 ? '' : 's'}</span>
        </div>
        <div className="row g-4">
          {visible.map((request) => (
            <div className="col-md-6 col-xl-4" key={request.id}><HelpRequestCard request={request} /></div>
          ))}
        </div>
        {!visible.length && (
          <div className="empty-state card ngo-card p-5 text-center">
            <h3>No matching requests</h3>
            <p className="text-muted">Try another search or category.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function HelpRequestDetails() {
  const { id } = useParams();
  const { requests, setContributions } = useAuth();
  const request = requests.find((item) => item.id === id);
  if (!request) return <div className="container py-5"><h1>Request not found</h1><Link to="/help-requests">Back to help requests</Link></div>;
  const progress = Math.min(100, Math.round((request.receivedAmount / request.requiredAmount) * 100));

  return (
    <div className="container py-5">
      <Link to="/help-requests" className="back-link">&larr; All help requests</Link>
      <div className="row g-5 mt-2">
        <div className="col-lg-6"><img src={request.image} alt={request.displayName} className="request-detail-image" /></div>
        <div className="col-lg-6">
          <div className="d-flex gap-2 flex-wrap mb-3"><span className="category-label">{request.category}</span><StatusBadge status={request.status} /></div>
          <h1 className="display-5 fw-bold text-ngo-primary">{request.title}</h1>
          <p className="lead text-muted">{request.summary}</p>
          <div className="d-flex justify-content-between small mb-2"><span>Received <strong>{money(request.receivedAmount)}</strong></span><span>Needed <strong>{money(request.requiredAmount)}</strong></span></div>
          <div className="progress mb-3"><div className="progress-bar" style={{ width: `${progress}%` }} /></div>
          <div className="d-flex justify-content-between small text-muted mb-4"><span>{progress}% supported</span><span>{request.contributors} contributors</span></div>
          {request.status !== 'COMPLETED' ? (
            <a href="#help-form" className="btn btn-ngo-primary btn-lg">I want to help <span aria-hidden="true">&rarr;</span></a>
          ) : (
            <div className="alert alert-success">This request has been completed. Thank you to every supporter.</div>
          )}
        </div>
      </div>
      <div className="row g-4 mt-3">
        <div className="col-lg-7">
          <div className="card ngo-card p-4 h-100">
            <h2 className="h4 fw-bold">The story</h2>
            <p className="text-muted">{request.story}</p>
            <h3 className="h5 fw-bold mt-4">Why support is needed</h3>
            <p className="text-muted">{request.whyHelp}</p>
            <h3 className="h5 fw-bold mt-4">What is needed</h3>
            <p className="text-muted mb-0">{request.supportType}</p>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card ngo-card p-4 h-100">
            <h2 className="h4 fw-bold">Trust verification</h2>
            <p className="text-muted small">This request was reviewed by the trust team and published only with approved information and consent. Private contact records are never exposed publicly.</p>
            <div className="small text-muted mb-3">Location: <strong>{request.location}</strong><br />Last updated: <strong>{request.updatedAt}</strong></div>
            <h3 className="h5 fw-bold">Latest updates</h3>
            {request.updates.map((update) => <div className="update-item" key={update}>{update}</div>)}
          </div>
        </div>
      </div>
      {request.status === 'COMPLETED' && (
        <div className="completion-note mt-4 p-4">
          <h2 className="h4">Appreciation from the trust</h2>
          <p className="mb-0">{request.appreciation}</p>
        </div>
      )}
      {request.status !== 'COMPLETED' && (
        <ContributionForm request={request} onSubmit={(item) => setContributions((current) => [item, ...current])} />
      )}
    </div>
  );
}

function ContributionForm({ request, onSubmit }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    donorName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    type: 'Financial Assistance',
    amount: '',
    anonymousPublic: false,
    message: ''
  });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.donorName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!validateEmail(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!validatePhone(form.phone)) {
      setError('Please enter a valid 10–15 digit phone number so the trust coordinator can verify and contact you.');
      return;
    }
    const payload = {
      id: `contribution-${Date.now()}`,
      requestId: request.id,
      ...form,
      donorUserId: user?.id || null,
      status: 'PENDING_VERIFICATION',
      createdAt: new Date().toISOString().slice(0, 10)
    };
    setSubmitting(true);
    try {
      if (supabaseDataService.isEnabled()) {
        await supabaseDataService.submitContribution(payload);
      }
      onSubmit(payload);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Unable to record your willingness to help right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div id="help-form" className="card ngo-card p-4 mt-5">
        <h2 className="h4">Thank you for offering support</h2>
        <p className="text-muted mb-0">Your willingness to help has been recorded for trust verification. This is not a completed payment.</p>
      </div>
    );
  }

  return (
    <form id="help-form" className="card ngo-card p-4 mt-5" onSubmit={submit} noValidate>
      <span className="section-eyebrow">Support this request (No login required)</span>
      <h2 className="h3 fw-bold text-ngo-primary">I want to help</h2>
      <p className="small text-muted">Tell the trust how you would like to assist. A coordinator will contact you.</p>
      {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
      <div className="row g-3">
        <div className="col-md-6"><label className="form-label">Name *<input className="form-control" required value={form.donorName} onChange={(e) => setForm({ ...form, donorName: e.target.value })} /></label></div>
        <div className="col-md-6"><label className="form-label">Email *<input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label></div>
        <div className="col-md-6"><label className="form-label">Phone *<input type="tel" className="form-control" required placeholder="10–15 digit phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label></div>
        <div className="col-md-6">
          <label className="form-label">Support type
            <select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {['Financial Assistance', 'Medical Expenses', 'Food and Groceries', 'Educational Support', 'Clothing', 'Medicines', 'Other Essential Needs'].map((type) => <option key={type}>{type}</option>)}
            </select>
          </label>
        </div>
        <div className="col-md-6"><label className="form-label">Amount, if applicable<input type="number" min="1" className="form-control" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label></div>
        <div className="col-12"><label className="form-label">Message<textarea className="form-control" rows="3" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label></div>
        <div className="col-12">
          <div className="form-check">
            <input id="contribAnonCheck" type="checkbox" className="form-check-input" checked={form.anonymousPublic} onChange={(e) => setForm({ ...form, anonymousPublic: e.target.checked })} />
            <label htmlFor="contribAnonCheck" className="form-check-label small">Keep my name anonymous publicly</label>
          </div>
        </div>
      </div>
      <button className="btn btn-ngo-primary mt-3" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit willingness to help'}</button>
    </form>
  );
}

export function RequestAssistance() {
  const { user, submitAssistanceRequest } = useAuth();
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    age: '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: '',
    district: '',
    category: 'Medical Assistance',
    situation: '',
    whyHelp: '',
    helpType: '',
    amount: '',
    familyMembers: ''
  });

  const update = (key, value) => setForm({ ...form, [key]: value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!validatePhone(form.phone)) {
      setError('Please enter a valid 10–15 digit phone number so the trust coordinator can reach you.');
      return;
    }
    if (!validateEmail(form.email)) {
      setError('Please enter a valid active email address.');
      return;
    }
    if (!form.district.trim() || !form.situation.trim() || !form.whyHelp.trim() || !form.helpType.trim()) {
      setError('Please fill in all required request details.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await submitAssistanceRequest(form);
      setSubmittedRecord(created);
    } catch (err) {
      setError(err.message || 'Unable to submit your assistance request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    const registerParams = new URLSearchParams({
      ref: submittedRecord.referenceNumber,
      code: submittedRecord.verificationCode,
      name: submittedRecord.fullName || '',
      email: submittedRecord.email || '',
      phone: submittedRecord.phone || ''
    }).toString();

    return (
      <div className="container py-5">
        <div className="confirmation-card text-center">
          <div className="confirmation-icon">✓</div>
          <h1>Request submitted successfully</h1>
          <p className="text-muted">
            Our trust team will review your information and contact you. Your request status is <strong>Pending Verification</strong>.
          </p>
          <div className="p-3 bg-light rounded border text-start small mb-4 d-grid gap-1">
            <div><strong>Request Reference Number:</strong> <code className="fs-6">{submittedRecord.referenceNumber}</code></div>
            <div><strong>Secure Verification Code:</strong> <code>{submittedRecord.verificationCode}</code></div>
            <div className="text-muted">Keep both values safe to check your application status anytime without an account.</div>
          </div>
          <div className="d-flex flex-wrap justify-content-center gap-2 mb-4">
            <Link to={`/track-request?ref=${encodeURIComponent(submittedRecord.referenceNumber)}`} className="btn btn-ngo-teal">
              Check Request Status &rarr;
            </Link>
            <Link to="/" className="btn btn-outline-secondary">Return home</Link>
          </div>
          {!user && (
            <div className="p-3 rounded border bg-white text-start small">
              <div className="fw-bold text-ngo-primary mb-1">Optional: Create an Applicant Account</div>
              <p className="text-muted mb-2">
                Want one dashboard for all your updates? Registration is completely optional.
              </p>
              <Link to={`/register/applicant?${registerParams}`} className="btn btn-outline-primary btn-sm">
                Create Optional Tracking Account
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-hero bg-ngo-primary text-white">
        <div className="container">
          <span className="hero-kicker">No registration required · Secure review</span>
          <h1>Request assistance</h1>
          <p className="text-white-50 mb-3">Share your situation securely. Our team will review it before anything is published.</p>
          <Link to="/track-request" className="btn btn-outline-light btn-sm">
            Already submitted? Check Request Status &rarr;
          </Link>
        </div>
      </div>
      <div className="container py-5">
        <form className="card ngo-card p-4 p-lg-5" onSubmit={submit} noValidate>
          <h2 className="h3 fw-bold text-ngo-primary">Tell us what support you need</h2>
          <p className="text-muted">Only approved information is published. Your phone, email, and street address remain private.</p>
          {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
          <fieldset className="border-0 p-0 mt-3">
            <legend className="h5 fw-bold">Personal information</legend>
            <div className="row g-3">
              <div className="col-md-6"><label className="form-label">Full name *<input className="form-control" required value={form.fullName} onChange={(e) => update('fullName', e.target.value)} /></label></div>
              <div className="col-md-2"><label className="form-label">Age<input type="number" min="0" className="form-control" value={form.age} onChange={(e) => update('age', e.target.value)} /></label></div>
              <div className="col-md-4"><label className="form-label">Phone number *<input className="form-control" required value={form.phone} onChange={(e) => update('phone', e.target.value)} /></label></div>
              <div className="col-md-6"><label className="form-label">Email *<input type="email" className="form-control" required value={form.email} onChange={(e) => update('email', e.target.value)} /></label></div>
              <div className="col-md-6"><label className="form-label">District *<input className="form-control" required value={form.district} onChange={(e) => update('district', e.target.value)} /></label></div>
              <div className="col-12"><label className="form-label">Address (kept private)<textarea className="form-control" rows="2" value={form.address} onChange={(e) => update('address', e.target.value)} /></label></div>
            </div>
          </fieldset>
          <fieldset className="border-0 p-0 mt-4">
            <legend className="h5 fw-bold">Request information</legend>
            <div className="row g-3">
              <div className="col-md-5">
                <label className="form-label">Request category
                  <select className="form-select" value={form.category} onChange={(e) => update('category', e.target.value)}>
                    {['Medical Assistance', 'Poor Families', 'Children’s Education', 'Food Assistance', 'Emergency Support', 'Disability Assistance', 'Elderly People', 'Other Assistance'].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
              </div>
              <div className="col-md-3"><label className="form-label">Required amount<input type="number" min="0" className="form-control" value={form.amount} onChange={(e) => update('amount', e.target.value)} /></label></div>
              <div className="col-md-4"><label className="form-label">Family members<input type="number" min="0" className="form-control" value={form.familyMembers} onChange={(e) => update('familyMembers', e.target.value)} /></label></div>
              <div className="col-12"><label className="form-label">Describe your situation *<textarea className="form-control" rows="3" required value={form.situation} onChange={(e) => update('situation', e.target.value)} /></label></div>
              <div className="col-md-6"><label className="form-label">Why do you need help? *<textarea className="form-control" rows="3" required value={form.whyHelp} onChange={(e) => update('whyHelp', e.target.value)} /></label></div>
              <div className="col-md-6"><label className="form-label">What type of help is required? *<textarea className="form-control" rows="3" required value={form.helpType} onChange={(e) => update('helpType', e.target.value)} /></label></div>
            </div>
          </fieldset>
          <div className="privacy-note mt-4">Your information is kept confidential for trust review. You will receive a Reference Number immediately after submitting.</div>
          <button className="btn btn-ngo-primary btn-lg mt-4" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit request for review'}</button>
        </form>
      </div>
    </div>
  );
}

export function TrackAssistanceRequest() {
  const { verifyAndLookupAssistanceRequest } = useAuth();
  const [params] = useSearchParams();
  const [referenceNumber, setReferenceNumber] = useState(params.get('ref') || '');
  const [verifier, setVerifier] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    try {
      if (supabaseDataService.isEnabled()) {
        const remote = await supabaseDataService.lookupAssistanceRequest(referenceNumber, verifier);
        if (remote) {
          setResult(remote);
          return;
        }
      }
      const verified = verifyAndLookupAssistanceRequest({ referenceNumber, verifier });
      setResult(verified);
    } catch (err) {
      setError(err.message || 'Verification failed.');
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: '640px' }}>
      <div className="card ngo-card p-4 p-md-5">
        <span className="section-eyebrow">Applicant Status Verification</span>
        <h2 className="fw-bold text-ngo-primary mb-2">Check Request Status</h2>
        <p className="small text-muted mb-4">
          Enter your Request Reference Number along with the registered phone number, email, or verification code to securely check your request status.
        </p>

        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}

        <form onSubmit={handleLookup} noValidate>
          <div className="mb-3">
            <label className="form-label fw-semibold">Request Reference Number *</label>
            <input
              className="form-control"
              required
              placeholder="e.g. TC-REQ-2026-A104"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
            />
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold">Registered Phone, Email, or Verification Code *</label>
            <input
              className="form-control"
              required
              placeholder="Enter phone, email, or 6-character verification code"
              value={verifier}
              onChange={(e) => setVerifier(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-ngo-primary w-100">Verify &amp; Check Status</button>
        </form>

        {result && (
          <div className="mt-4 pt-4 border-top">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
              <div>
                <div className="small text-muted">Reference</div>
                <h5 className="fw-bold text-ngo-primary mb-0">{result.referenceNumber}</h5>
              </div>
              <StatusBadge status={result.status} />
            </div>
            <div className="small text-muted mb-3 d-grid gap-1">
              <div><strong>Category:</strong> {result.category}</div>
              <div><strong>District:</strong> {result.district}</div>
              <div><strong>Submitted:</strong> {result.submittedAt}</div>
              <div><strong>Verified Contact:</strong> {result.maskedContact}</div>
            </div>
            <h6 className="fw-bold text-ngo-primary">Coordinator Updates</h6>
            {result.updates.map((u, idx) => <div className="update-item" key={idx}>{u}</div>)}
          </div>
        )}

        <div className="small text-muted text-center mt-4 pt-3 border-top">
          Want a dashboard for your requests? <Link to="/register/applicant" className="fw-semibold">Create Optional Applicant Account</Link>
        </div>
      </div>
    </div>
  );
}

export function Activities() {
  const { activities } = useAuth();
  const visibleActivities = (activities || []).filter((activity) => activity.published !== false);
  return (
    <div>
      <div className="page-hero bg-ngo-primary text-white">
        <div className="container">
          <span className="hero-kicker">Practical care in action</span>
          <h1>Our activities</h1>
          <p className="text-white-50 mb-0">See how supporters, volunteers, and local partners turn care into measurable action.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row g-4">
          {visibleActivities.map((activity) => (
            <div className="col-md-6 col-lg-4" key={activity.id}>
              <article className="card ngo-card activity-card h-100 overflow-hidden">
                <img
                  src={sanitizeImageUrl(activity.imageUrl || activity.image, '/images/thisaigal/thisaigal_community_outreach2.jpeg')}
                  alt={activity.title}
                />
                <div className="card-body">
                  <span className="section-eyebrow">{activity.category}</span>
                  <h2 className="h5 fw-bold mt-2">{activity.title}</h2>
                  <div className="small text-muted mb-3">{activity.date} · {activity.location}</div>
                  <p className="text-muted mb-0">{activity.description}</p>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
