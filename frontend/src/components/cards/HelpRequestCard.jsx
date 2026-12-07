import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export default function HelpRequestCard({ request }) {
  const progress = Math.min(100, Math.round((request.receivedAmount / request.requiredAmount) * 100));
  return <article className="card ngo-card help-request-card h-100 overflow-hidden">
    <div className="help-request-image-wrap"><img src={request.image} alt={request.consent ? request.displayName : 'An approved support request'} /><span className={`urgency-badge urgency-${request.urgency.toLowerCase()}`}>{request.urgency}</span></div>
    <div className="card-body d-flex flex-column">
      <div className="d-flex justify-content-between align-items-start gap-2 mb-2"><span className="category-label">{request.category}</span><StatusBadge status={request.status} /></div>
      <h3 className="h5 fw-bold text-ngo-primary">{request.title}</h3>
      <p className="small text-muted mb-2">{request.summary}</p>
      <div className="small text-muted mb-3">{request.location}</div>
      <div className="d-flex justify-content-between small mb-2"><span>Received <strong>{money(request.receivedAmount)}</strong></span><span>Goal <strong>{money(request.requiredAmount)}</strong></span></div>
      <div className="progress mb-3" role="progressbar" aria-label={`${progress}% assistance received`} aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><div className="progress-bar" style={{ width: `${progress}%` }} /></div>
      <div className="card-actions mt-auto"><Link to={`/help-requests/${request.id}`} className="btn btn-outline-primary">View details</Link>{request.status !== 'COMPLETED' && <Link to={`/help-requests/${request.id}#help-form`} className="btn btn-ngo-teal">Help now <span aria-hidden="true">→</span></Link>}</div>
    </div>
  </article>;
}
