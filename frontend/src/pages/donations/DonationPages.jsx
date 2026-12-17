import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import DonationForm from '../../components/forms/DonationForm';

export function Donate() {
  const [params] = useSearchParams();
  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold">Support Our Humanitarian Work</h1>
          <p className="text-white-50 mb-0">100% Income Tax Exemption under Section 80G · Verified Server-Side Payment Receipts.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-8">
            <DonationForm
              preselectedProgrammeId={params.get('programme') || ''}
              preselectedCampaignId={params.get('campaign') || ''}
            />
          </div>
          <div className="col-lg-4">
            <div className="card ngo-card p-4">
              <h5 className="fw-bold text-ngo-primary">Donation Transparency</h5>
              <ul className="small text-muted d-grid gap-2 ps-3 mb-0">
                <li>Every payment is verified by our Spring Boot backend using the Razorpay checkout signature and captured-payment status.</li>
                <li>A payment confirmation is sent after the donation is verified.</li>
                <li>Questions? <Link to="/faq">Read Donation FAQ</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DonationSuccess() {
  return (
    <div className="container py-5 text-center">
      <div className="card ngo-card p-5 mx-auto" style={{ maxWidth: '560px' }}>
        <h2 className="fw-bold text-success">Contribution Verified</h2>
        <p className="text-muted">Thank you! Your contribution has been verified by the server and recorded.</p>
        <Link to="/" className="btn btn-ngo-primary">Return Home</Link>
      </div>
    </div>
  );
}

export function DonationFailure() {
  return (
    <div className="container py-5 text-center">
      <div className="card ngo-card p-5 mx-auto" style={{ maxWidth: '560px' }}>
        <h2 className="fw-bold text-danger">Payment Not Completed</h2>
        <p className="text-muted">Your payment was not verified. If your account was charged, contact support with your order reference before retrying.</p>
        <Link to="/donate" className="btn btn-ngo-primary">Try Again</Link>
      </div>
    </div>
  );
}
