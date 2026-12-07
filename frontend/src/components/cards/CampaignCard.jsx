import React from 'react';
import { Link } from 'react-router-dom';

export default function CampaignCard({ campaign }) {
  const pct = campaign.goalAmount > 0
    ? Math.min(100, Math.round((campaign.raisedAmount / campaign.goalAmount) * 100))
    : 0;

  return (
    <div className="card ngo-card campaign-card h-100 overflow-hidden">
      <img
        src={campaign.imageUrl || '/images/hero/hero-humanity.jpg'}
        alt={campaign.title}
        style={{ height: '190px', objectFit: 'cover' }}
      />
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="badge bg-light text-dark border">{campaign.programme}</span>
          <span className={`badge ${campaign.status === 'COMPLETED' ? 'bg-success' : 'bg-ngo-secondary'}`}>
            {campaign.status}
          </span>
        </div>
        <h5 className="card-title text-ngo-primary fw-bold">{campaign.title}</h5>
        <div className="small text-muted mb-2">⌖ {campaign.location || 'Villuppuram, Tamil Nadu'}</div>
        <p className="card-text small text-muted flex-grow-1">{campaign.summary}</p>
        <div className="campaign-metrics row g-2 p-2 mb-3 text-center"><div className="col-4"><span>Goal</span><strong>₹{Number(campaign.goalAmount).toLocaleString('en-IN')}</strong></div><div className="col-4"><span>Raised</span><strong>₹{Number(campaign.raisedAmount).toLocaleString('en-IN')}</strong></div><div className="col-4"><span>Remaining</span><strong className="urgent">₹{Math.max(0, Number(campaign.goalAmount) - Number(campaign.raisedAmount)).toLocaleString('en-IN')}</strong></div></div>
        <div className="progress mb-2" style={{ height: '8px' }}>
          <div className="progress-bar bg-ngo-secondary" style={{ width: `${pct}%` }} />
        </div>
        <div className="d-flex justify-content-between small text-muted mb-3">
          <span>Raised: ₹{Number(campaign.raisedAmount).toLocaleString('en-IN')}</span>
          <span>Goal: ₹{Number(campaign.goalAmount).toLocaleString('en-IN')}</span>
        </div>
        <div className="card-actions mt-auto">
          <Link to={`/campaigns/${campaign.slug}`} className="btn btn-outline-primary">View Details</Link>
          <Link to={`/donate?campaign=${campaign.id}`} className="btn btn-ngo-teal">Donate Now <span aria-hidden="true">&rarr;</span></Link>
        </div>
      </div>
    </div>
  );
}
