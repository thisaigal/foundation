import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DonationForm from '../../components/forms/DonationForm';

export default function CampaignDetails() {
  const { slug } = useParams();
  const { campaigns } = useAuth();
  const campaign = campaigns.find((c) => c.slug === slug);

  if (!campaign) {
    return (
      <div className="container py-5 text-center">
        <h2>Campaign Not Found</h2>
        <Link to="/campaigns" className="btn btn-ngo-primary mt-2">All Campaigns</Link>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <Link to="/campaigns" className="small text-decoration-none">&larr; Back to Campaigns</Link>
      <div className="row g-4 mt-2">
        <div className="col-lg-6">
          <img src={campaign.imageUrl} alt={campaign.title} className="img-fluid rounded-4 mb-3" />
          <h2 className="fw-bold text-ngo-primary">{campaign.title}</h2>
          <p className="text-muted">{campaign.summary}</p>
        </div>
        <div className="col-lg-6">
          <DonationForm preselectedCampaignId={campaign.id} />
        </div>
      </div>
    </div>
  );
}
