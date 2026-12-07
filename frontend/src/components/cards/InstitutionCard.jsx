import React from 'react';
import { Link } from 'react-router-dom';

export default function InstitutionCard({ institution }) {
  return (
    <div className="card ngo-card institution-card h-100 overflow-hidden">
      <img
        src={institution.image || '/images/nature/forest-background.jpg'}
        alt={institution.name}
        style={{ height: '175px', objectFit: 'cover' }}
      />
      <div className="card-body d-flex flex-column">
        <div className="d-flex align-items-center gap-2 mb-2"><span className="badge bg-ngo-primary rounded-circle p-2">{institution.code.charAt(0)}</span><span className="small text-muted">Villuppuram, Tamil Nadu</span></div>
        <span className="badge bg-light text-ngo-secondary border align-self-start mb-2">{institution.code}</span>
        <h5 className="card-title fw-bold">{institution.name}</h5>
        <p className="card-text small text-muted flex-grow-1">{institution.tagline}</p>
        <div className="card-actions mt-auto"><Link to={`/institutions/${institution.slug}`} className="btn btn-outline-primary">View Details</Link><Link to="/donate" className="btn btn-ngo-teal">Explore <span aria-hidden="true">&rarr;</span></Link></div>
      </div>
    </div>
  );
}
