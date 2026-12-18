import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_ANNUAL_REPORTS } from '../../data/platformData';
import { sanitizeNavigationLink } from '../../utils/security';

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
          {stories.filter((s) => s.published !== false).map((s) => (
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
        {stories.filter((s) => s.published !== false).map((s) => (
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
  const { annualReports } = useAuth();
  const reports = Array.isArray(annualReports) ? annualReports : DEFAULT_ANNUAL_REPORTS;

  return (
    <div className="container py-5">
      <h1 className="fw-bold text-ngo-primary mb-4">Annual Reports &amp; Audited Disclosures</h1>
      {reports.length > 0 ? (
        <div className="d-grid gap-3">
          {reports.map((report) => {
            const docLink = report.documentUrl ? sanitizeNavigationLink(report.documentUrl, '') : '';
            return (
              <div key={report.id || report.title} className="card ngo-card p-4">
                {report.fiscalYear && (
                  <span className="badge bg-light text-ngo-secondary border align-self-start mb-2">
                    {report.fiscalYear}
                  </span>
                )}
                <h5 className="fw-bold text-ngo-primary">{report.title}</h5>
                <p className="text-muted mb-0" style={{ whiteSpace: 'pre-line' }}>{report.summary}</p>
                {docLink && (
                  <div className="mt-3">
                    <a
                      href={docLink}
                      target={docLink.startsWith('http') ? '_blank' : undefined}
                      rel={docLink.startsWith('http') ? 'noreferrer' : undefined}
                      className="btn btn-outline-primary btn-sm"
                    >
                      View / Download Report &rarr;
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card ngo-card p-4 text-muted">
          No annual reports are currently published. Check back soon or publish a report from the Admin Console.
        </div>
      )}
    </div>
  );
}
