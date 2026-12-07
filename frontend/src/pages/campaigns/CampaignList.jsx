import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import CampaignCard from '../../components/cards/CampaignCard';

export default function CampaignList() {
  const { campaigns } = useAuth();
  const [filter, setFilter] = useState('ALL');

  const filtered = filter === 'ALL' ? campaigns : campaigns.filter((c) => c.status === filter);

  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold">Humanitarian Campaigns</h1>
          <p className="text-white-50 mb-0">Track funding goals, verified progress, and active relief drives.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="btn-group mb-4">
          {['ALL', 'ACTIVE', 'COMPLETED'].map((st) => (
            <button key={st} className={`btn btn-sm ${filter === st ? 'btn-ngo-primary' : 'btn-outline-secondary'}`} onClick={() => setFilter(st)}>
              {st}
            </button>
          ))}
        </div>
        <div className="row g-4">
          {filtered.map((c) => (
            <div key={c.id} className="col-md-6 col-lg-4">
              <CampaignCard campaign={c} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
