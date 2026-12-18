import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { sanitizeImageUrl } from '../../utils/security';

const toList = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (!value || typeof value !== 'string') return [];
  return value.split(',').map((item) => item.trim()).filter(Boolean);
};

export default function InstitutionDetails() {
  const { slug } = useParams();
  const { institutions } = useAuth();
  const inst = institutions.find((i) => i.slug === slug);

  if (!inst) {
    return (
      <div className="container py-5 text-center">
        <h2>Institution Not Found</h2>
        <Link to="/institutions" className="btn btn-ngo-primary mt-2">All Institutions</Link>
      </div>
    );
  }

  const imageSrc = sanitizeImageUrl(inst.heroImageUrl || inst.image, '/images/nature/forest-background.jpg');
  const services = toList(inst.services);
  const activities = toList(inst.activities);

  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <span className="badge bg-ngo-secondary mb-2">{inst.code}</span>
          <h1 className="fw-bold">{inst.name}</h1>
          <p className="text-white-50 mb-0">{inst.tagline}</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-8">
            <img src={imageSrc} alt={inst.name} className="img-fluid rounded-4 mb-4 w-100" style={{ maxHeight: '360px', objectFit: 'cover' }} />
            <h3 className="fw-bold text-ngo-primary">Introduction</h3>
            <p className="text-muted" style={{ whiteSpace: 'pre-line' }}>{inst.introduction || inst.tagline}</p>
            {inst.missionObjectives && (
              <>
                <h5 className="fw-bold mt-4">Mission &amp; Objectives</h5>
                <p className="text-muted" style={{ whiteSpace: 'pre-line' }}>{inst.missionObjectives}</p>
              </>
            )}
            <div className="row g-3 mt-3">
              <div className="col-md-6">
                <div className="card ngo-card p-3 h-100">
                  <h6 className="fw-bold text-ngo-primary">Services</h6>
                  <ul className="small text-muted mb-0">
                    {services.length > 0 ? services.map((s) => <li key={s}>{s}</li>) : <li>Community support &amp; training</li>}
                  </ul>
                </div>
              </div>
              <div className="col-md-6">
                <div className="card ngo-card p-3 h-100">
                  <h6 className="fw-bold text-ngo-secondary">Key Activities</h6>
                  <ul className="small text-muted mb-0">
                    {activities.length > 0 ? activities.map((a) => <li key={a}>{a}</li>) : <li>Field workshops &amp; camps</li>}
                  </ul>
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-4">
            <div className="card ngo-card p-4">
              <h5 className="fw-bold text-ngo-primary">Institution Contact</h5>
              <p className="small text-muted mb-1"><strong>Location:</strong> {inst.location || 'Villuppuram, Tamil Nadu'}</p>
              <p className="small text-muted mb-1"><strong>Email:</strong> {inst.contactEmail || 'thisaigalfoundation@gmail.com'}</p>
              {inst.contactPhone && <p className="small text-muted mb-3"><strong>Phone:</strong> {inst.contactPhone}</p>}
              {!inst.contactPhone && <div className="mb-3" />}
              <Link to="/contact" className="btn btn-ngo-primary w-100">Send Enquiry</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
