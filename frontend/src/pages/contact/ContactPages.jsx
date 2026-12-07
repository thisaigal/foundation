import React from 'react';
import ContactForm from '../../components/forms/ContactForm';
import { FAQS } from '../../data/platformData';

export function Contact() {
  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold">Contact Us</h1>
          <p className="text-white-50 mb-0">Reach our administrative office, programme desks, or institutions.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card ngo-card p-4 h-100">
              <h4 className="fw-bold text-ngo-primary mb-3">Administrative Office</h4>
              <p className="text-muted mb-2"><strong>Address:</strong> #6, Sri Ganesh Nagar, Vazhudareddy, Villuppuram - 605401</p>
              <p className="text-muted mb-2"><strong>Email:</strong> thisaigalfoundation@gmail.com</p>
              <p className="text-muted mb-0"><strong>Website:</strong> www.thisaigal.org</p>
            </div>
          </div>
          <div className="col-lg-7">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}

export function FAQ() {
  return (
    <div className="container py-5" style={{ maxWidth: '820px' }}>
      <h1 className="fw-bold text-ngo-primary mb-4">Frequently Asked Questions</h1>
      <div className="d-grid gap-3">
        {FAQS.map((item) => (
          <div key={item.q} className="card ngo-card p-4">
            <h6 className="fw-bold text-ngo-primary">{item.q}</h6>
            <p className="text-muted mb-0 small">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PolicyPage({ title }) {
  return (
    <div className="container py-5" style={{ maxWidth: '820px' }}>
      <h1 className="fw-bold text-ngo-primary mb-3">{title}</h1>
      <div className="card ngo-card p-4">
        <p className="text-muted mb-0">
          ThisaiGal Humanitarian Platform is committed to beneficiary privacy, child safeguarding,
          WCAG accessibility, and transparent Section 80G donation handling.
        </p>
      </div>
    </div>
  );
}
