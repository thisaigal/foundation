import React from 'react';
import { Link } from 'react-router-dom';
import ContactForm from '../../components/forms/ContactForm';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_POLICIES, FAQS } from '../../data/platformData';

export function Contact() {
  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold">Contact Us</h1>
          <p className="text-white-50 mb-0">Reach our administrative office, programme desks, or institutions.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card ngo-card p-4 h-100">
              <h4 className="fw-bold text-ngo-primary mb-3">Administrative Office</h4>
              <p className="text-muted mb-2"><strong>Address:</strong> #6, Sri Ganesh Nagar, Vazhudareddy, Villuppuram - 605401</p>
              <p className="text-muted mb-2"><strong>Email:</strong> thisaigalfoundation@gmail.com</p>
              <p className="text-muted mb-0"><strong>Website:</strong> www.thisaigal.org</p>
            </div>
          </div>
          <div className="col-lg-7">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}

export function FAQ() {
  return (
    <div className="container py-5" style={{ maxWidth: '820px' }}>
      <h1 className="fw-bold text-ngo-primary mb-4">Frequently Asked Questions</h1>
      <div className="d-grid gap-3">
        {FAQS.map((item) => (
          <div key={item.q} className="card ngo-card p-4">
            <h6 className="fw-bold text-ngo-primary">{item.q}</h6>
            <p className="text-muted mb-0 small">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const POLICY_NAV_LINKS = [
  { key: 'privacy-policy', to: '/privacy-policy', label: 'Privacy Policy' },
  { key: 'terms', to: '/terms', label: 'Terms & Conditions' },
  { key: 'donation-policy', to: '/donation-policy', label: 'Donation & Refund Policy' },
  { key: 'child-safeguarding', to: '/child-safeguarding', label: 'Child Safeguarding' },
  { key: 'accessibility', to: '/accessibility', label: 'Accessibility' }
];

export function PolicyPage({ title, policyKey = 'privacy-policy' }) {
  const { policiesContent } = useAuth();
  const resolved = {
    ...DEFAULT_POLICIES[policyKey],
    ...(policiesContent?.[policyKey] || {})
  };
  const displayTitle = resolved.title || title;
  const processSteps = Array.isArray(resolved.processSteps) ? resolved.processSteps : [];
  const sections = Array.isArray(resolved.sections) ? resolved.sections : [];

  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container" style={{ maxWidth: '940px' }}>
          <span className="badge bg-ngo-secondary mb-2">Governance, Safeguards &amp; Platform Process</span>
          <h1 className="fw-bold mb-2">{displayTitle}</h1>
          <p className="text-white-50 mb-1">{resolved.subtitle}</p>
          {resolved.lastUpdated && (
            <div className="small text-white-50">Last Reviewed: {resolved.lastUpdated}</div>
          )}
        </div>
      </div>

      <div className="container py-5" style={{ maxWidth: '940px' }}>
        <div className="d-flex flex-wrap gap-2 mb-4">
          {POLICY_NAV_LINKS.map((item) => (
            <Link
              key={item.key}
              to={item.to}
              className={`btn btn-sm ${item.key === policyKey ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {processSteps.length > 0 && (
          <div className="card ngo-card p-4 mb-4 border-start border-4 border-success bg-light">
            <span className="text-ngo-secondary fw-bold text-uppercase small mb-1">Verified Operational Process</span>
            <h5 className="fw-bold text-ngo-primary mb-3">How Security &amp; Safeguarding Are Enforced</h5>
            <div className="d-grid gap-2">
              {processSteps.map((step, idx) => (
                <div key={idx} className="d-flex align-items-start gap-2 small">
                  <span className="badge bg-ngo-primary rounded-pill mt-1">{idx + 1}</span>
                  <span className="text-dark">{step}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="d-grid gap-3 mb-4">
          {sections.map((sec, idx) => (
            <section key={sec.heading || idx} className="card ngo-card p-4">
              <h5 className="fw-bold text-ngo-primary mb-2">{sec.heading}</h5>
              <p className="text-muted mb-0" style={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
                {sec.body}
              </p>
            </section>
          ))}
        </div>

        <div className="card ngo-card p-4 bg-light">
          <div className="row g-3 align-items-center">
            <div className="col-md-8">
              <h6 className="fw-bold text-ngo-primary mb-1">Questions, Verification, or Grievance Desk</h6>
              <p className="small text-muted mb-0">
                Administrative Office: #6, Sri Ganesh Nagar, Vazhudareddy, Villuppuram - 605401 · Email: thisaigalfoundation@gmail.com
              </p>
            </div>
            <div className="col-md-4 d-flex flex-wrap gap-2 justify-content-md-end">
              <Link to="/about/governance" className="btn btn-outline-primary btn-sm">Governance</Link>
              <Link to="/track-request" className="btn btn-outline-secondary btn-sm">Track Request</Link>
              <Link to="/contact" className="btn btn-ngo-primary btn-sm">Contact Trust</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
