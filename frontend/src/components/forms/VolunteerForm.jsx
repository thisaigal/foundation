import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { volunteerService } from '../../services/volunteerService';
import { validateEmail, validatePhone } from '../../utils/security';

export default function VolunteerForm() {
  const { setVolunteers } = useAuth();
  const [form, setForm] = useState({
    fullName: '', email: '', phone: '', city: '', areaOfInterest: 'Education & Learning', availability: 'Weekends', motivation: ''
  });
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!validateEmail(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!validatePhone(form.phone)) {
      setError('Please enter a valid 10-15 digit phone number.');
      return;
    }
    try {
      const saved = await volunteerService.apply(form);
      setVolunteers((prev) => [saved, ...prev]);
      setFeedback('Thank you! Your volunteer application has been submitted with status PENDING.');
      setForm({ fullName: '', email: '', phone: '', city: '', areaOfInterest: 'Education & Learning', availability: 'Weekends', motivation: '' });
    } catch (err) {
      if (!err?.response && import.meta.env.DEV && import.meta.env.VITE_ENABLE_LOCAL_DEMO === 'true') {
        setVolunteers((prev) => [{ id: Date.now(), ...form, status: 'PENDING' }, ...prev]);
        setFeedback('Thank you! Your volunteer application has been submitted with status PENDING.');
        setForm({ fullName: '', email: '', phone: '', city: '', areaOfInterest: 'Education & Learning', availability: 'Weekends', motivation: '' });
        return;
      }
      setError(err?.response?.data?.message || 'Unable to submit volunteer application right now. Please try again.');
    }
  };

  return (
    <form className="card ngo-card p-4" onSubmit={handleSubmit} noValidate>
      <h4 className="fw-bold text-ngo-primary mb-3">Volunteer Registration</h4>
      {error && <div className="alert alert-danger">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label">Full Name *</label>
          <input className="form-control" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Email *</label>
          <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Phone *</label>
          <input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">City</label>
          <input className="form-control" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Area of Interest</label>
          <select className="form-select" value={form.areaOfInterest} onChange={(e) => setForm({ ...form, areaOfInterest: e.target.value })}>
            <option>Education &amp; Learning</option>
            <option>Health &amp; Nutrition</option>
            <option>Women Empowerment</option>
            <option>Environment &amp; Climate Action</option>
            <option>Emergency &amp; Community Support</option>
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label">Availability</label>
          <select className="form-select" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
            <option>Weekends</option>
            <option>Weekdays</option>
            <option>Remote / Flexible</option>
          </select>
        </div>
        <div className="col-12">
          <label className="form-label">Motivation</label>
          <textarea rows="3" className="form-control" value={form.motivation} onChange={(e) => setForm({ ...form, motivation: e.target.value })} />
        </div>
      </div>
      <button type="submit" className="btn btn-ngo-primary mt-3">Submit Volunteer Application</button>
    </form>
  );
}
