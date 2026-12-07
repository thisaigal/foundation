import React from 'react';
import { useAuth } from '../../context/AuthContext';

export function ImpactOverview() {
  const { impactStats, stories } = useAuth();
  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold">Our Impact &amp; Achievements</h1>
          <p className="text-white-50 mb-0">Verified impact statistics, community projects, and beneficiary outcomes.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row g-4 mb-5 text-center">
          {impactStats.map((st) => (
            <div key={st.metricKey} className="col-6 col-md-3">
              <div className="card ngo-card p-4">
                <h2 className="fw-bold text-ngo-primary">{Number(st.metricValue).toLocaleString('en-IN')}{st.displaySuffix}</h2>
                <div className="small text-muted">{st.label}</div>
              </div>
            </div>
          ))}
        </div>
        <h3 className="fw-bold text-ngo-primary mb-3">Featured Impact Stories</h3>
        <div className="row g-4">
          {stories.map((s) => (
            <div key={s.id} className="col-md-6">
              <div className="card ngo-card p-4 h-100">
                <h5 className="fw-bold">{s.title}</h5>
                <p className="text-muted small mb-0">{s.summary}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SuccessStories() {
  const { stories } = useAuth();
  return (
    <div className="container py-5">
      <h1 className="fw-bold text-ngo-primary mb-4">Success Stories</h1>
      <div className="row g-4">
        {stories.map((s) => (
          <div key={s.id} className="col-md-6">
            <div className="card ngo-card overflow-hidden h-100">
              <img src={s.imageUrl} alt={s.title} style={{ height: '220px', objectFit: 'cover' }} />
              <div className="p-4">
                <span className="badge bg-ngo-secondary mb-2">{s.location}</span>
                <h5 className="fw-bold">{s.title}</h5>
                <p className="text-muted mb-0">{s.summary}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnnualReports() {
  return (
    <div className="container py-5">
      <h1 className="fw-bold text-ngo-primary mb-4">Annual Reports &amp; Audited Disclosures</h1>
      <div className="card ngo-card p-4">
        <h5>2025–2026 Annual Activity &amp; Impact Report</h5>
        <p className="text-muted">Official activity documentation covering Women Empowerment, Child Welfare, IBM Vocational Training, Women FPO, and 80G Relief Funds.</p>
      </div>
    </div>
  );
}
