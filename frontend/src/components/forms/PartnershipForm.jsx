import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { volunteerService } from '../../services/volunteerService';
import { validateEmailReason, validatePhone } from '../../utils/security';

export default function PartnershipForm() {
  const { setPartnerships } = useAuth();
  const [form, setForm] = useState({
    organisationName: '', contactPerson: '', contactEmail: '', contactPhone: '', partnershipType: 'CSR Partnership', proposalSummary: ''
  });
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    if (form.organisationName.trim().length < 2 || form.contactPerson.trim().length < 2) {
      setError('Organisation name and contact person are required.');
      return;
    }
    const emailErr = validateEmailReason(form.contactEmail);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (!validatePhone(form.contactPhone)) {
      setError('Please enter a valid 10–15 digit contact phone number.');
      return;
    }
    try {
      const saved = await volunteerService.submitPartnership(form);
      setPartnerships((prev) => [saved, ...prev]);
      setFeedback('CSR / Institutional partnership enquiry submitted. Our partnerships desk will reach out shortly.');
      setForm({ organisationName: '', contactPerson: '', contactEmail: '', contactPhone: '', partnershipType: 'CSR Partnership', proposalSummary: '' });
    } catch (err) {
      if (!err?.response && import.meta.env.DEV && import.meta.env.VITE_ENABLE_LOCAL_DEMO === 'true') {
        setPartnerships((prev) => [{ id: Date.now(), ...form, status: 'NEW' }, ...prev]);
        setFeedback('CSR / Institutional partnership enquiry submitted. Our partnerships desk will reach out shortly.');
        setForm({ organisationName: '', contactPerson: '', contactEmail: '', contactPhone: '', partnershipType: 'CSR Partnership', proposalSummary: '' });
        return;
      }
      setError(err?.response?.data?.message || 'Unable to submit partnership enquiry right now. Please try again.');
    }
  };

  return (
    <form className="card ngo-card p-4" onSubmit={handleSubmit} noValidate>
      <h4 className="fw-bold text-ngo-primary mb-3">CSR &amp; Institutional Partnership Enquiry</h4>
      {error && <div className="alert alert-danger">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label">Organisation Name *</label>
          <input className="form-control" required value={form.organisationName} onChange={(e) => setForm({ ...form, organisationName: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Contact Person *</label>
          <input className="form-control" required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Email *</label>
          <input type="email" className="form-control" required value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Contact Phone *</label>
          <input type="tel" className="form-control" required placeholder="10–15 digit phone" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
        </div>
        <div className="col-md-12">
          <label className="form-label">Partnership Type</label>
          <select className="form-select" value={form.partnershipType} onChange={(e) => setForm({ ...form, partnershipType: e.target.value })}>
            <option>CSR Partnership</option>
            <option>Corporate Sponsorship</option>
            <option>Institutional Collaboration</option>
          </select>
        </div>
        <div className="col-12">
          <label className="form-label">Proposal Summary</label>
          <textarea rows="3" className="form-control" value={form.proposalSummary} onChange={(e) => setForm({ ...form, proposalSummary: e.target.value })} />
        </div>
      </div>
      <button type="submit" className="btn btn-ngo-teal mt-3">Submit Partnership Enquiry</button>
    </form>
  );
}
