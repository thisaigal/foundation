import React from 'react';
import { Link } from 'react-router-dom';

function PageBanner({ title, subtitle }) {
  return (
    <div className="bg-ngo-primary text-white py-5">
      <div className="container">
        <h1 className="fw-bold mb-2">{title}</h1>
        <p className="text-white-50 mb-0">{subtitle}</p>
      </div>
    </div>
  );
}

export function OurStory() {
  return (
    <div>
      <PageBanner title="Our Story" subtitle="From grassroots relief in Villuppuram to an integrated humanitarian platform." />
      <div className="container py-5">
        <p className="lead">
          Founded to ensure empowerment and dignity for all, our work spans women’s rights advocacy,
          child welfare, vocational skill building, rural farmer collectives, and emergency relief.
        </p>
        <div className="row g-4 mt-2">
          <div className="col-md-6">
            <img src="/images/thisaigal/Activity_Report_Page1.jpeg" alt="Activity Report Page 1" className="img-fluid rounded border shadow-sm" />
          </div>
          <div className="col-md-6">
            <img src="/images/thisaigal/Activity_Report_Page2.jpeg" alt="Activity Report Page 2" className="img-fluid rounded border shadow-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function VisionMission() {
  return (
    <div>
      <PageBanner title="Vision &amp; Mission" subtitle="Guided by compassion, accountability, and sustainable development." />
      <div className="container py-5">
        <div className="row g-4">
          <div className="col-md-6">
            <div className="card ngo-card p-4 h-100">
              <h3 className="fw-bold text-ngo-primary">Our Vision</h3>
              <p className="mb-0 text-muted">
                An inclusive, self-reliant society where women, children, elderly residents, and
                marginalized communities live with safety, health, education, and dignity.
              </p>
            </div>
          </div>
          <div className="col-md-6">
            <div className="card ngo-card p-4 h-100">
              <h3 className="fw-bold text-ngo-secondary">Our Mission</h3>
              <p className="mb-0 text-muted">
                Deliver verified community programmes, operate specialised learning and wellness
                institutions, and uphold 100% financial transparency.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OurValues() {
  const values = [
    { title: 'Dignity & Safeguarding', desc: 'Child protection, consent-based storytelling, and respectful beneficiary care.' },
    { title: 'Transparency', desc: 'Server-verified transactions, Section 80G compliance, and annual public impact audits.' },
    { title: 'Sustainability', desc: 'Environmental conservation, Women FPO collectives, and long-term skill building.' }
  ];
  return (
    <div>
      <PageBanner title="Our Values &amp; Approach" subtitle="Core principles shaping every field intervention." />
      <div className="container py-5">
        <div className="row g-4">
          {values.map((v) => (
            <div key={v.title} className="col-md-4">
              <div className="card ngo-card p-4 h-100">
                <h5 className="fw-bold text-ngo-primary">{v.title}</h5>
                <p className="text-muted mb-0">{v.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Leadership() {
  const desks = [
    { title: 'Board of Directors', desc: 'Oversees institutional strategy, statutory compliance, and safeguarding policies.' },
    { title: 'Governing Council', desc: 'Guides programme expansion across education, health, and rural livelihoods.' },
    { title: 'Advisory Board', desc: 'Provides medical, legal, and educational expertise for CEDIS, SAYN, BCT, and SUGAM.' }
  ];
  return (
    <div>
      <PageBanner title="Our Leadership &amp; Governance Bodies" subtitle="Board of Directors, Governing Council, and Advisory Board." />
      <div className="container py-5">
        <div className="row g-4">
          {desks.map((d) => (
            <div key={d.title} className="col-md-4">
              <div className="card ngo-card p-4 h-100">
                <h5 className="fw-bold text-ngo-primary">{d.title}</h5>
                <p className="text-muted mb-0">{d.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Governance() {
  return (
    <div>
      <PageBanner title="Transparency &amp; Governance" subtitle="Section 80G compliance, audited fund utilization, and safeguarding." />
      <div className="container py-5">
        <div className="card ngo-card p-4">
          <h4 className="fw-bold text-ngo-primary">Accountability Commitments</h4>
          <p className="text-muted">
            All online donations undergo server-side signature verification before updating campaign
            totals. Annual reports and statutory disclosures are published openly.
          </p>
          <Link to="/impact/reports" className="btn btn-ngo-primary btn-sm align-self-start">View Annual Reports</Link>
        </div>
      </div>
    </div>
  );
}
