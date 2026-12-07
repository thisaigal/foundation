import React from 'react';
import { Link } from 'react-router-dom';

export default function ProgrammeCard({ programme }) {
  return (
    <div className="card ngo-card programme-card h-100 overflow-hidden">
      <img
        src={programme.heroImageUrl || '/images/community/community-food-support.jpg'}
        alt={programme.title}
        className="card-img-top"
        style={{ height: '185px', objectFit: 'cover' }}
      />
      <div className="card-body d-flex flex-column">
        <div className="d-flex align-items-center gap-2 mb-2"><span className="badge bg-ngo-secondary rounded-circle p-2">{programme.title.charAt(0)}</span><span className="small text-muted">Villuppuram, Tamil Nadu</span></div>
        <h5 className="card-title text-ngo-primary fw-bold">{programme.title}</h5>
        <p className="card-text small text-muted flex-grow-1">{programme.shortDescription}</p>
        <div className="card-actions mt-auto"><Link to={`/programmes/${programme.slug}`} className="btn btn-outline-primary">View Details</Link><Link to="/donate" className="btn btn-ngo-teal">Donate Now <span aria-hidden="true">&rarr;</span></Link></div>
      </div>
    </div>
  );
}
