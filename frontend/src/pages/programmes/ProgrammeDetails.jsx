import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function renderParagraphs(text, fallback = '') {
  const value = String(text || fallback || '').trim();
  if (!value) return null;
  return value.split(/\n+/).map((para, idx) => (
    <p key={idx} className="text-muted mb-2">{para.trim()}</p>
  ));
}

export default function ProgrammeDetails() {
  const { slug } = useParams();
  const { programmes, campaigns } = useAuth();
  const programme = programmes.find((p) => p.slug === slug);

  if (!programme) {
    return (
      <div className="container py-5 text-center">
        <h2>Programme Not Found</h2>
        <Link to="/programmes" className="btn btn-ngo-primary mt-2">All Programmes</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <Link to="/programmes" className="text-white-50 small text-decoration-none">&larr; Back to Our Work</Link>
          <h1 className="fw-bold mt-2">{programme.title}</h1>
          <p className="text-white-50 mb-0">{programme.shortDescription}</p>
        </div>
      </div>

      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-8">
            <img
              src={programme.heroImageUrl}
              alt={programme.title}
              className="img-fluid rounded-4 mb-4 w-100"
              style={{ maxHeight: '380px', objectFit: 'cover' }}
            />
            <h3 className="fw-bold text-ngo-primary">Overview</h3>
            {renderParagraphs(programme.overview, programme.shortDescription)}
            <h5 className="fw-bold mt-4">Problems Addressed</h5>
            {renderParagraphs(programme.problemsAddressed)}
            <h5 className="fw-bold mt-4">Objectives</h5>
            {renderParagraphs(programme.objectives)}
            <h5 className="fw-bold mt-4">Activities &amp; Services</h5>
            {renderParagraphs(programme.activitiesServices)}
            <h5 className="fw-bold mt-4">Target Beneficiaries &amp; Approach</h5>
            {renderParagraphs(
              [programme.targetBeneficiaries, programme.implementationApproach].filter(Boolean).join('\n\n')
            )}
          </div>

          <div className="col-lg-4">
            <div className="card ngo-card p-4 mb-4">
              <h5 className="fw-bold text-ngo-primary mb-3">Programme Impact</h5>
              {(programme.stats || []).map((st) => (
                <div key={st.label} className="d-flex justify-content-between py-2 border-bottom">
                  <span className="text-muted">{st.label}</span>
                  <strong className="text-ngo-secondary">{st.value}</strong>
                </div>
              ))}
              <div className="d-grid gap-2 mt-4">
                <Link to={`/donate?programme=${programme.id}`} className="btn btn-ngo-teal">
                  Donate to This Programme
                </Link>
                <Link to="/get-involved/volunteer" className="btn btn-outline-primary">
                  Volunteer for This Programme
                </Link>
                <Link to="/contact" className="btn btn-outline-secondary btn-sm">
                  Contact Programme Desk
                </Link>
              </div>
            </div>

            <div className="card ngo-card p-4">
              <h6 className="fw-bold text-ngo-primary">Related Campaigns</h6>
              {campaigns.slice(0, 2).map((c) => (
                <div key={c.id} className="mt-2 pb-2 border-bottom">
                  <Link to={`/campaigns/${c.slug}`} className="fw-semibold text-decoration-none">{c.title}</Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
