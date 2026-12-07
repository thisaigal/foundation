import React from 'react';
import VolunteerForm from '../../components/forms/VolunteerForm';
import PartnershipForm from '../../components/forms/PartnershipForm';

export function Volunteer() {
  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold">Become a Volunteer</h1>
          <p className="text-white-50 mb-0">Support field drives, remedial tutoring, health camps, and environmental conservation.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <VolunteerForm />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Partnerships() {
  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold">Corporate &amp; CSR Partnerships</h1>
          <p className="text-white-50 mb-0">Partner with our 12 programmes and 4 specialised institutions for measurable CSR impact.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <PartnershipForm />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Careers() {
  return (
    <div className="container py-5">
      <h1 className="fw-bold text-ngo-primary mb-3">Careers &amp; Internships</h1>
      <p className="text-muted">We welcome social work fellows, BCT remedial educators, and community coordinators.</p>
      <div className="row g-3 mt-2">
        {[
          { role: 'Field Programme Coordinator (Villuppuram)', type: 'Full-Time' },
          { role: 'Remedial Educator — BCT Dyslexia Academy', type: 'Full-Time / Part-Time' },
          { role: 'Social Impact & Documentation Intern', type: 'Internship (3 Months)' }
        ].map((job) => (
          <div key={job.role} className="col-md-4">
            <div className="card ngo-card p-4 h-100">
              <span className="badge bg-ngo-secondary align-self-start mb-2">{job.type}</span>
              <h6 className="fw-bold">{job.role}</h6>
              <p className="small text-muted mb-0">Send CV to thisaigalfoundation@gmail.com</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
