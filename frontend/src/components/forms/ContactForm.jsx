import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { volunteerService } from '../../services/volunteerService';

export default function ContactForm() {
  const { setEnquiries } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const saved = await volunteerService.submitContact(form);
      setEnquiries((prev) => [saved, ...prev]);
    } catch {
      setEnquiries((prev) => [{ id: Date.now(), ...form, status: 'UNREAD' }, ...prev]);
    }
    setFeedback('Your message has been sent. Our team will respond within 1–2 business days.');
    setForm({ name: '', email: '', phone: '', subject: '', message: '' });
  };

  return (
    <form className="card ngo-card p-4" onSubmit={handleSubmit}>
      <h4 className="fw-bold text-ngo-primary mb-3">Send an Enquiry</h4>
      {feedback && <div className="alert alert-success">{feedback}</div>}
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label">Your Name *</label>
          <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Email *</label>
          <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Phone</label>
          <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Subject</label>
          <input className="form-control" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        </div>
        <div className="col-12">
          <label className="form-label">Message *</label>
          <textarea rows="4" className="form-control" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
        </div>
      </div>
      <button type="submit" className="btn btn-ngo-primary mt-3">Send Message</button>
    </form>
  );
}
