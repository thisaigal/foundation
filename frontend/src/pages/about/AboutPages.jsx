import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CHRONOLOGICAL_MILESTONES, DEFAULT_VISION_MISSION } from '../../data/platformData';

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
  const { visionMission } = useAuth();
  const vm = { ...DEFAULT_VISION_MISSION, ...(visionMission || {}) };

  return (
    <div>
      <PageBanner title="Our Story &amp; Strategic Architecture" subtitle={vm.motto || 'Ensuring the Empowerment and Dignity for All.'} />
      <div className="container py-5">
        <div className="card ngo-card p-4 mb-4">
          <span className="text-ngo-secondary fw-bold text-uppercase small mb-1">{vm.edgeFramework || 'EDGE Architecture'}</span>
          <h3 className="fw-bold text-ngo-primary mb-2">{vm.aboutHeadline}</h3>
          <p className="text-muted mb-2">{vm.aboutDescription}</p>
          <p className="small text-muted mb-0">
            <strong>Operational Philosophy:</strong> {vm.operationalPhilosophy}
          </p>
        </div>

        <h4 className="fw-bold text-ngo-primary mb-3">Chronological Track Record of Impact (2022–2026)</h4>
        <div className="row g-3 mb-5">
          {CHRONOLOGICAL_MILESTONES.map((item) => (
            <div key={item.year} className="col-md-6">
              <div className="card ngo-card p-4 h-100">
                <span className="badge bg-ngo-secondary align-self-start mb-2">{item.year}</span>
                <h6 className="fw-bold text-ngo-primary">{item.title}</h6>
                <p className="small text-muted mb-0">{item.summary}</p>
              </div>
            </div>
          ))}
        </div>

        <h4 className="fw-bold text-ngo-primary mb-3">Grassroots Field Activity Reports</h4>
        <div className="row g-4 mt-1">
          <div className="col-md-6">
            <img src="/images/thisaigal/Activity_Report_Page1.jpeg" alt="ThisaiGal Activities Overview" className="img-fluid rounded border shadow-sm" />
          </div>
          <div className="col-md-6">
            <img src="/images/thisaigal/Activity_Report_Page2.jpeg" alt="ThisaiGal Programmes and Women Empowerment" className="img-fluid rounded border shadow-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function VisionMission() {
  const { visionMission } = useAuth();
  const vm = { ...DEFAULT_VISION_MISSION, ...(visionMission || {}) };
  const objectives = Array.isArray(vm.objectives) && vm.objectives.length
    ? vm.objectives
    : DEFAULT_VISION_MISSION.objectives;

  return (
    <div>
      <PageBanner title="Vision, Mission &amp; Core Objectives" subtitle={vm.motto || 'Ensuring the Empowerment and Dignity for All.'} />
      <div className="container py-5">
        <div className="card ngo-card p-4 mb-4 border-start border-4 border-success bg-light">
          <div className="row g-3 align-items-center">
            <div className="col-md-8">
              <span className="text-ngo-secondary fw-bold text-uppercase small">Trust Motto &amp; Pledge</span>
              <h5 className="fw-bold text-ngo-primary mt-1 mb-1">&ldquo;{vm.motto || 'Ensuring the Empowerment and Dignity for All'}&rdquo;</h5>
              <p className="small text-muted mb-0">{vm.pledge}</p>
            </div>
            <div className="col-md-4 d-flex gap-2 justify-content-md-end flex-wrap">
              <Link to="/about/values" className="btn btn-outline-primary btn-sm">Core Values</Link>
              <Link to="/about/governance" className="btn btn-ngo-primary btn-sm">Governance</Link>
            </div>
          </div>
        </div>

        <div className="row g-4 mb-5">
          <div className="col-md-6">
            <div className="card ngo-card p-4 h-100">
              <h3 className="fw-bold text-ngo-primary">{vm.visionTitle}</h3>
              <p className="mb-0 text-muted">
                {vm.visionStatement || vm.homeVisionText}
              </p>
            </div>
          </div>
          <div className="col-md-6">
            <div className="card ngo-card p-4 h-100">
              <h3 className="fw-bold text-ngo-secondary">{vm.missionTitle}</h3>
              <p className="mb-0 text-muted">
                {vm.missionStatement || vm.homeMissionText}
              </p>
            </div>
          </div>
        </div>

        <h4 className="fw-bold text-ngo-primary mb-3">Core Objectives (EDGE Strategic Framework)</h4>
        <div className="row g-3">
          {objectives.map((obj) => (
            <div key={obj.id || obj.title} className="col-md-6 col-lg-4">
              <div className="card ngo-card p-4 h-100">
                <h6 className="fw-bold text-ngo-primary">{obj.title}</h6>
                <p className="small text-muted mb-0">{obj.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OurValues() {
  const { visionMission } = useAuth();
  const values = Array.isArray(visionMission?.values) && visionMission.values.length
    ? visionMission.values
    : DEFAULT_VISION_MISSION.values;
  return (
    <div>
      <PageBanner title="Our Values &amp; Approach" subtitle="Core principles shaping every field intervention." />
      <div className="container py-5">
        <div className="row g-4">
          {values.map((v, idx) => (
            <div key={v.id || `${v.title}-${idx}`} className="col-md-4">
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
    { title: 'Governing Board of Trustees', desc: 'Exercises fiduciary oversight, approves safeguarding and ethical stewardship charters, and guides long-term trust strategy.' },
    { title: 'Executive Directorate', desc: 'Leads programme execution across Women Empowerment, Child Protection, SHG/JLG Federations, Youth Leadership, and Relief Drives.' },
    { title: 'Grassroots Field Force & Advisory Desks', desc: 'Community social workers, legal literacy educators, and specialised centres (CEDIS, SAYN, BCT, SUGAM) delivering on-ground outcomes.' }
  ];
  return (
    <div>
      <PageBanner title="Three-Tier Institutional Leadership" subtitle="Governing Board of Trustees, Executive Directorate, and Grassroots Field Force." />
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
  const pillars = [
    {
      title: 'Three-Tier Governance & Independent Audit',
      desc: 'Financial records are maintained under double-entry bookkeeping and audited annually by an independent Chartered Accountant. Statutory charitable trust compliance is maintained without exposing sensitive internal registration identifiers online.'
    },
    {
      title: 'Server-Verified Donation Lifecycle',
      desc: 'Every online contribution creates a tracked order on our API backend, verifies payment signatures cryptographically via Razorpay before changing status to SUCCESS, and prevents duplicate payment processing.'
    },
    {
      title: 'Privacy & Role-Based Security',
      desc: 'User passwords are salted and cryptographically hashed, guest donations keep contact details private, administrative routes require verified authentication, and privileged Support Staff only access assigned modules.'
    },
    {
      title: 'POSH ICC & Child Safeguarding Oversight',
      desc: 'An Internal Complaints Committee (POSH Act, 2013) and Child Rights safeguarding standards protect women staff, volunteers, mothers, and children across all field activities and digital channels.'
    }
  ];

  return (
    <div>
      <PageBanner title="Transparency, Governance &amp; Security" subtitle="Section 80G trust compliance, independent auditing, safeguarding, and verified platform security." />
      <div className="container py-5">
        <div className="row g-4 mb-4">
          {pillars.map((item) => (
            <div key={item.title} className="col-md-6">
              <div className="card ngo-card p-4 h-100">
                <h5 className="fw-bold text-ngo-primary mb-2">{item.title}</h5>
                <p className="small text-muted mb-0">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="card ngo-card p-4 bg-light">
          <h5 className="fw-bold text-ngo-primary mb-2">Public Reports &amp; Governance Policies</h5>
          <p className="small text-muted mb-3">
            Review our audited annual activity disclosures and five core statutory &amp; safety policies:
          </p>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/impact/reports" className="btn btn-ngo-primary btn-sm">Annual Reports</Link>
            <Link to="/privacy-policy" className="btn btn-outline-primary btn-sm">Privacy Policy</Link>
            <Link to="/terms" className="btn btn-outline-primary btn-sm">Terms &amp; Conditions</Link>
            <Link to="/donation-policy" className="btn btn-outline-primary btn-sm">Donation &amp; Refund Policy</Link>
            <Link to="/child-safeguarding" className="btn btn-outline-primary btn-sm">Child Safeguarding</Link>
            <Link to="/accessibility" className="btn btn-outline-primary btn-sm">Accessibility</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
