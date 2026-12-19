import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { volunteerService } from '../../services/volunteerService';
import { validateEmailReason, validatePhone } from '../../utils/security';

export default function ContactForm() {
  const { setEnquiries } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    if (form.name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    const emailErr = validateEmailReason(form.email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (!validatePhone(form.phone)) {
      setError('Please enter a valid 10–15 digit phone number.');
      return;
    }
    if (form.message.trim().length < 5) {
      setError('Please enter a message of at least 5 characters.');
      return;
    }
    try {
      const saved = await volunteerService.submitContact(form);
      setEnquiries((prev) => [saved, ...prev]);
      setFeedback('Your message has been sent. Our team will respond within 1–2 business days.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      if (!err?.response && import.meta.env.DEV && import.meta.env.VITE_ENABLE_LOCAL_DEMO === 'true') {
        setEnquiries((prev) => [{ id: Date.now(), ...form, status: 'UNREAD' }, ...prev]);
        setFeedback('Your message has been sent. Our team will respond within 1–2 business days.');
        setForm({ name: '', email: '', phone: '', subject: '', message: '' });
        return;
      }
      setError(err?.response?.data?.message || 'Unable to send your enquiry right now. Please try again later.');
    }
  };

  return (
    <form className="card ngo-card p-4" onSubmit={handleSubmit} noValidate>
      <h4 className="fw-bold text-ngo-primary mb-3">Send an Enquiry</h4>
      {error && <div className="alert alert-danger">{error}</div>}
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
          <label className="form-label">Phone Number *</label>
          <input type="tel" className="form-control" required placeholder="10–15 digit phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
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
