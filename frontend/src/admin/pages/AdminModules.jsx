import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { REQUEST_STATUSES } from '../../data/helpData';
import { sanitizeImageUrl } from '../../utils/security';

function SectionHeader({ eyebrow, title, description }) {
  return <div className="mb-4"><span className="admin-eyebrow">{eyebrow}</span><h3 className="fw-bold text-ngo-primary mb-1">{title}</h3><p className="text-muted mb-0">{description}</p></div>;
}

export function AdminGallery() {
  const { childrenPhotos, setChildrenPhotos } = useAuth();
  const [title, setTitle] = useState('');
  const [src, setSrc] = useState('');
  const [uploadError, setUploadError] = useState('');

  const addPhoto = (e) => {
    e.preventDefault();
    setUploadError('');
    if (!title.trim() || !src.trim()) return;
    const safeSrc = sanitizeImageUrl(src, '');
    if (!safeSrc) {
      setUploadError('Please enter a valid relative (/images/...) or https:// image URL.');
      return;
    }
    setChildrenPhotos((photos) => [{ id: Date.now(), title: title.trim(), src: safeSrc, category: 'Children' }, ...photos]);
    setTitle('');
    setSrc('');
  };

  const importPhotos = (e) => {
    setUploadError('');
    const files = Array.from(e.target.files || []);
    files.forEach((file, index) => {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
        setUploadError('Skipped unsupported or >2MB file(s). Only PNG, JPEG, and WEBP under 2 MB are allowed.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const safeSrc = typeof reader.result === 'string' ? sanitizeImageUrl(reader.result, '') : '';
        if (safeSrc) {
          setChildrenPhotos((photos) => [{
            id: `${Date.now()}-${index}`,
            title: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
            src: safeSrc,
            category: 'Imported'
          }, ...photos]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  return <div>
    <SectionHeader eyebrow="Content studio" title="Children Photo Management" description="Create new photo entries or import field photos for the children’s gallery." />
    {uploadError && <div className="alert alert-danger py-2 small">{uploadError}</div>}
    <div className="row g-4 mb-4">
      <div className="col-lg-7"><div className="card ngo-card p-4 h-100 admin-action-card"><div className="d-flex gap-3 align-items-start mb-3"><span className="admin-card-icon">＋</span><div><h5 className="fw-bold mb-1">Create a photo entry</h5><p className="text-muted small mb-0">Add a hosted image with a clear caption.</p></div></div><form onSubmit={addPhoto}><input className="form-control mb-2" placeholder="Photo title" value={title} onChange={(e) => setTitle(e.target.value)} required /><input className="form-control mb-3" type="text" placeholder="Image URL (https://... or /images/...)" value={src} onChange={(e) => setSrc(e.target.value)} required /><button className="btn btn-ngo-primary">Add photo to gallery</button></form></div></div>
      <div className="col-lg-5"><div className="card ngo-card p-4 h-100 admin-action-card"><div className="d-flex gap-3 align-items-start mb-3"><span className="admin-card-icon admin-card-icon--teal">↑</span><div><h5 className="fw-bold mb-1">Import children photos</h5><p className="text-muted small mb-0">Select one or more JPG, PNG, or WEBP files.</p></div></div><label className="upload-dropzone"><input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={importPhotos} /> <span className="fw-semibold">Choose photos to import</span><small className="d-block text-muted mt-1">Captions use each filename</small></label></div></div>
    </div>
    <div className="d-flex justify-content-between align-items-end mb-3"><div><span className="admin-eyebrow">Current collection</span><h4 className="fw-bold text-ngo-primary mb-0">Children’s photos <span className="badge bg-ngo-secondary ms-2">{childrenPhotos.length}</span></h4></div></div>
    <div className="row g-4">{childrenPhotos.map((photo) => <div className="col-sm-6 col-xl-4" key={photo.id}><div className="card ngo-card overflow-hidden h-100"><img src={photo.src} alt={photo.title} className="admin-photo-preview" /><div className="p-3"><div className="small text-ngo-secondary fw-semibold text-uppercase">{photo.category}</div><h6 className="fw-bold mb-3">{photo.title}</h6><button className="btn btn-outline-danger btn-sm" onClick={() => setChildrenPhotos((photos) => photos.filter((item) => item.id !== photo.id))}>Remove</button></div></div></div>)}</div>
  </div>;
}

export function AdminImpactContent() {
  const { impactStats, setImpactStats, stories, setStories } = useAuth();
  const [metric, setMetric] = useState({ label: '', value: '', suffix: '+' });
  const [achievement, setAchievement] = useState({ title: '', summary: '' });
  const addMetric = (e) => { e.preventDefault(); if (!metric.label.trim() || !metric.value.trim()) return; setImpactStats((items) => [...items, { metricKey: `${Date.now()}`, label: metric.label.trim(), metricValue: metric.value.trim(), displaySuffix: metric.suffix }]); setMetric({ label: '', value: '', suffix: '+' }); };
  const addAchievement = (e) => { e.preventDefault(); if (!achievement.title.trim() || !achievement.summary.trim()) return; setStories((items) => [{ id: Date.now(), title: achievement.title.trim(), summary: achievement.summary.trim(), location: 'New achievement' }, ...items]); setAchievement({ title: '', summary: '' }); };
  return <div><SectionHeader eyebrow="Impact content" title="Information & Achievements" description="Keep the organisation’s verified numbers and community achievements clear, current, and ready to publish." />
    <div className="row g-4 mb-4"><div className="col-xl-6"><div className="card ngo-card p-4 h-100 admin-action-card"><div className="d-flex gap-3 align-items-start mb-3"><span className="admin-card-icon">#</span><div><h5 className="fw-bold mb-1">Impact information</h5><p className="text-muted small mb-0">Add a verified metric for the public impact strip.</p></div></div><form onSubmit={addMetric}><div className="row g-2"><div className="col-md-6"><input className="form-control" placeholder="Metric name" value={metric.label} onChange={(e) => setMetric({ ...metric, label: e.target.value })} required /></div><div className="col-md-3"><input className="form-control" placeholder="Value" value={metric.value} onChange={(e) => setMetric({ ...metric, value: e.target.value })} required /></div><div className="col-md-3"><select className="form-select" value={metric.suffix} onChange={(e) => setMetric({ ...metric, suffix: e.target.value })}><option>+</option><option>none</option></select></div></div><button className="btn btn-ngo-primary mt-3">Add information</button></form><div className="admin-list mt-4">{impactStats.map((item) => <div className="admin-list-row" key={item.metricKey}><span>{item.label}</span><strong>{item.metricValue}{item.displaySuffix === 'none' ? '' : item.displaySuffix}</strong><button className="btn btn-link text-danger p-0" onClick={() => setImpactStats((items) => items.filter((entry) => entry.metricKey !== item.metricKey))}>Remove</button></div>)}</div></div></div>
      <div className="col-xl-6"><div className="card ngo-card p-4 h-100 admin-action-card"><div className="d-flex gap-3 align-items-start mb-3"><span className="admin-card-icon admin-card-icon--gold">★</span><div><h5 className="fw-bold mb-1">Achievement highlights</h5><p className="text-muted small mb-0">Share concise, evidence-based outcomes and milestones.</p></div></div><form onSubmit={addAchievement}><input className="form-control mb-2" placeholder="Achievement title" value={achievement.title} onChange={(e) => setAchievement({ ...achievement, title: e.target.value })} required /><textarea className="form-control mb-3" rows="3" placeholder="What changed? Add the verified outcome..." value={achievement.summary} onChange={(e) => setAchievement({ ...achievement, summary: e.target.value })} required /><button className="btn btn-ngo-primary">Add achievement</button></form><div className="admin-list mt-4">{stories.map((item) => <div className="admin-story-row" key={item.id}><div><strong>{item.title}</strong><p className="small text-muted mb-0">{item.summary}</p></div><button className="btn btn-link text-danger p-0" onClick={() => setStories((items) => items.filter((entry) => entry.id !== item.id))}>Remove</button></div>)}</div></div></div></div>
  </div>;
}

export function AdminProgrammes() {
  const { programmes, setProgrammes } = useAuth();
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setProgrammes((prev) => [
      { id: Date.now(), slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title, shortDescription, heroImageUrl: '/images/community/community-food-support.jpg' },
      ...prev
    ]);
    setTitle('');
    setShortDescription('');
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">Programme Management</h3>
      <form className="card ngo-card p-3 mb-4" onSubmit={handleAdd}>
        <div className="row g-2">
          <div className="col-md-4"><input className="form-control" placeholder="Programme Title" required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="col-md-6"><input className="form-control" placeholder="Short Description" required value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-ngo-primary w-100">+ Add</button></div>
        </div>
      </form>
      <DataTable
        columns={[
          { key: 'title', header: 'Programme' },
          { key: 'shortDescription', header: 'Summary' },
          {
            key: 'actions', header: 'Actions',
            render: (r) => <button className="btn btn-outline-danger btn-sm" onClick={() => setProgrammes((p) => p.filter((x) => x.id !== r.id))}>Delete</button>
          }
        ]}
        rows={programmes}
      />
    </div>
  );
}

export function AdminInstitutions() {
  const { institutions, setInstitutions } = useAuth();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    setInstitutions((prev) => [
      { id: Date.now(), code, slug: code.toLowerCase(), name, tagline: 'Specialised NGO Institution', location: 'Tamil Nadu' },
      ...prev
    ]);
    setCode('');
    setName('');
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">Institution Management</h3>
      <form className="card ngo-card p-3 mb-4" onSubmit={handleAdd}>
        <div className="row g-2">
          <div className="col-md-3"><input className="form-control" placeholder="Code (e.g. CEDIS)" required value={code} onChange={(e) => setCode(e.target.value)} /></div>
          <div className="col-md-7"><input className="form-control" placeholder="Institution Full Name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-ngo-primary w-100">+ Add</button></div>
        </div>
      </form>
      <DataTable
        columns={[
          { key: 'code', header: 'Code' },
          { key: 'name', header: 'Institution Name' },
          { key: 'location', header: 'Location' },
          {
            key: 'actions', header: 'Actions',
            render: (r) => <button className="btn btn-outline-danger btn-sm" onClick={() => setInstitutions((p) => p.filter((x) => x.id !== r.id))}>Delete</button>
          }
        ]}
        rows={institutions}
      />
    </div>
  );
}

export function AdminCampaigns() {
  const { campaigns, setCampaigns } = useAuth();
  const [title, setTitle] = useState('');
  const [programme, setProgramme] = useState('Emergency & Community Support');
  const [summary, setSummary] = useState('');
  const [goalAmount, setGoalAmount] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/thisaigal/thisaigal_community_outreach2.jpeg');
  const [editing, setEditing] = useState(null);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setCampaigns((prev) => [
      {
        id: Date.now(),
        slug: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
        title: title.trim(),
        programme: programme.trim() || 'General',
        summary: summary.trim() || title.trim(),
        goalAmount: Number(goalAmount || 100000),
        raisedAmount: 0,
        status: 'ACTIVE',
        featured: false,
        imageUrl: sanitizeImageUrl(imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')
      },
      ...prev
    ]);
    setTitle('');
    setSummary('');
    setGoalAmount('');
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    if (!editing?.title?.trim()) return;
    setCampaigns((prev) => prev.map((item) => (
      item.id === editing.id
        ? {
            ...item,
            ...editing,
            title: editing.title.trim(),
            summary: editing.summary?.trim() || editing.title.trim(),
            goalAmount: Number(editing.goalAmount || 0),
            raisedAmount: Number(editing.raisedAmount || 0)
          }
        : item
    )));
    setEditing(null);
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">Campaign Management</h3>
      <form className="card ngo-card p-3 mb-4" onSubmit={handleAdd}>
        <div className="row g-2">
          <div className="col-md-4"><input className="form-control" placeholder="Campaign Title" required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="col-md-3"><input className="form-control" placeholder="Programme" value={programme} onChange={(e) => setProgramme(e.target.value)} /></div>
          <div className="col-md-3"><input type="number" className="form-control" placeholder="Goal Amount (₹)" required value={goalAmount} onChange={(e) => setGoalAmount(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-ngo-primary w-100">+ Add</button></div>
          <div className="col-md-7"><input className="form-control" placeholder="Campaign description / summary" value={summary} onChange={(e) => setSummary(e.target.value)} /></div>
          <div className="col-md-5"><input className="form-control" placeholder="Image URL (/images/...)" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} /></div>
        </div>
      </form>

      {editing && (
        <form className="card ngo-card p-4 mb-4" onSubmit={handleUpdate}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-ngo-primary mb-0">Edit Campaign</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setEditing(null)} />
          </div>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold w-100">Title<input className="form-control mt-1" required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></label>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold w-100">Programme<input className="form-control mt-1" value={editing.programme || ''} onChange={(e) => setEditing({ ...editing, programme: e.target.value })} /></label>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold w-100">Status
                <select className="form-select mt-1" value={editing.status || 'ACTIVE'} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </label>
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold w-100">Description / Summary<textarea className="form-control mt-1" rows="2" value={editing.summary || ''} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} /></label>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold w-100">Goal (₹)<input type="number" className="form-control mt-1" value={editing.goalAmount ?? 0} onChange={(e) => setEditing({ ...editing, goalAmount: e.target.value })} /></label>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold w-100">Raised (₹)<input type="number" className="form-control mt-1" value={editing.raisedAmount ?? 0} onChange={(e) => setEditing({ ...editing, raisedAmount: e.target.value })} /></label>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold w-100">Image URL<input className="form-control mt-1" value={editing.imageUrl || ''} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} /></label>
            </div>
            <div className="col-12 d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div className="form-check">
                <input id="campaignFeaturedCheck" type="checkbox" className="form-check-input" checked={Boolean(editing.featured)} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} />
                <label htmlFor="campaignFeaturedCheck" className="form-check-label small fw-semibold">Featured campaign</label>
              </div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-ngo-primary">Save campaign</button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </form>
      )}

      <DataTable
        columns={[
          { key: 'title', header: 'Campaign' },
          { key: 'status', header: 'Status' },
          { key: 'goalAmount', header: 'Goal (₹)', render: (c) => `₹${Number(c.goalAmount).toLocaleString('en-IN')}` },
          {
            key: 'actions', header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button className="btn btn-outline-primary btn-sm" onClick={() => setEditing({ ...r })}>Edit</button>
                <button className="btn btn-outline-danger btn-sm" onClick={() => setCampaigns((p) => p.filter((x) => x.id !== r.id))}>Delete</button>
              </div>
            )
          }
        ]}
        rows={campaigns}
      />
    </div>
  );
}

export function AdminDonations() {
  const { donations, setDonations, recordAudit, lookupPaymentsByUniqueId } = useAuth();
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

  const verifyManual = (d) => {
    const receiptNumber = d.receiptNumber || `80G-${new Date().getFullYear()}-${String(d.id).slice(-4)}`;
    setDonations((p) => p.map((x) => (
      x.id === d.id
        ? { ...x, status: 'SUCCESS', receiptNumber, verifiedAt: x.verifiedAt || new Date().toISOString() }
        : x
    )));
    recordAudit?.('DONATION_VERIFIED_ADMIN', 'Donation', `Admin verified donation ${d.id} (₹${d.amount}).`);
  };

  const handleLookup = (e) => {
    e.preventDefault();
    setLookupError('');
    const result = lookupPaymentsByUniqueId?.(lookupQuery);
    if (!result) {
      setLookupResult(null);
      setLookupError('No donor or payment record matched that Unique ID, Receipt, Order ID, or Email.');
      return;
    }
    setLookupResult(result);
    recordAudit?.('UNIQUE_ID_PAYMENT_LOOKUP', 'Donation', `Checked payment summary for ${result.uniqueId} (${result.fullName}).`);
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">Donation Management &amp; Unique ID Lookup</h3>

      <div className="card ngo-card p-4 mb-4">
        <span className="admin-eyebrow mb-1">Donor Payment Investigation</span>
        <h5 className="fw-bold text-ngo-primary mb-2">Check Who Paid &amp; How Much by Unique ID</h5>
        <p className="small text-muted mb-3">
          Enter a Donor / Customer Unique ID (e.g. <code>TC-DNR-2026-1001</code> or <code>TC-GST-...</code>), Donation Ref, Order ID, Receipt Number, or Email.
        </p>
        <form className="row g-2 align-items-center" onSubmit={handleLookup}>
          <div className="col-md-8">
            <input
              className="form-control"
              placeholder="Enter Unique ID (TC-DNR-..., TC-GST-...), Order ID, or Email"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <button type="submit" className="btn btn-ngo-primary w-100">Check ID</button>
          </div>
          <div className="col-md-2">
            <button
              type="button"
              className="btn btn-outline-secondary w-100"
              onClick={() => { setLookupQuery(''); setLookupResult(null); setLookupError(''); }}
            >
              Clear
            </button>
          </div>
        </form>

        {lookupError && <div className="alert alert-warning py-2 small mt-3 mb-0">{lookupError}</div>}

        {lookupResult && (
          <div className="mt-4 pt-3 border-top">
            <div className="row g-3 mb-3">
              <div className="col-lg-6">
                <div className="p-3 rounded bg-light border h-100 small d-grid gap-1">
                  <div className="fw-bold text-ngo-primary">Customer / Donor Profile</div>
                  <div><strong>Unique ID:</strong> <code>{lookupResult.uniqueId}</code></div>
                  <div><strong>Who Paid:</strong> {lookupResult.fullName} <span className="badge bg-light text-dark border ms-1">{lookupResult.role}</span></div>
                  <div><strong>Email:</strong> {lookupResult.email}</div>
                  <div><strong>Phone:</strong> {lookupResult.phone}</div>
                </div>
              </div>
              <div className="col-lg-6">
                <div className="p-3 rounded bg-light border h-100 small d-grid gap-1">
                  <div className="fw-bold text-ngo-primary">Payment Totals</div>
                  <div><strong>Total Verified Paid:</strong> <span className="text-success fw-bold fs-6">₹{Number(lookupResult.totalPaid).toLocaleString('en-IN')}</span></div>
                  <div><strong>Pending Amount:</strong> <span className="text-warning fw-semibold">₹{Number(lookupResult.totalPending).toLocaleString('en-IN')}</span></div>
                  <div><strong>Transactions:</strong> {lookupResult.verifiedCount} verified / {lookupResult.totalCount} total</div>
                </div>
              </div>
            </div>

            {lookupResult.donations.length > 0 && (
              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Ref ID</th>
                      <th>Order / Payment ID</th>
                      <th>Receipt</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lookupResult.donations.map((d) => (
                      <tr key={d.id}>
                        <td className="small">{d.createdAt || '—'}</td>
                        <td><code>{d.id}</code></td>
                        <td className="small">{d.gatewayOrderId || '—'}{d.gatewayPaymentId ? ` / ${d.gatewayPaymentId}` : ''}</td>
                        <td className="small">{d.receiptNumber || '—'}</td>
                        <td className="fw-semibold">₹{Number(d.amount).toLocaleString('en-IN')}</td>
                        <td><span className={`badge ${d.status === 'SUCCESS' ? 'bg-success' : 'bg-warning text-dark'}`}>{d.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      <DataTable
        columns={[
          { key: 'donorUniqueId', header: 'Unique ID', render: (d) => <code>{d.donorUniqueId || '—'}</code> },
          { key: 'id', header: 'Ref ID' },
          { key: 'donorName', header: 'Donor', render: (d) => `${d.donorName}${d.anonymousPublic ? ' (Anonymous Public)' : ''}${d.isGuest ? ' · Guest' : ''}` },
          { key: 'donorEmail', header: 'Email' },
          { key: 'donorPhone', header: 'Phone', render: (d) => d.donorPhone || '—' },
          { key: 'amount', header: 'Amount', render: (d) => `₹${Number(d.amount).toLocaleString('en-IN')}` },
          { key: 'status', header: 'Status' },
          {
            key: 'actions', header: 'Actions',
            render: (d) => (
              <div className="d-flex gap-1">
                {d.status !== 'SUCCESS' && (
                  <button className="btn btn-outline-success btn-sm" onClick={() => verifyManual(d)}>Verify</button>
                )}
                <button className="btn btn-outline-danger btn-sm" onClick={() => setDonations((p) => p.filter((x) => x.id !== d.id))}>Delete</button>
              </div>
            )
          }
        ]}
        rows={donations}
      />
    </div>
  );
}

export function AdminVolunteers() {
  const { volunteers, setVolunteers } = useAuth();
  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">Volunteer Management</h3>
      <DataTable
        columns={[
          { key: 'fullName', header: 'Applicant' },
          { key: 'email', header: 'Email' },
          { key: 'areaOfInterest', header: 'Interest' },
          { key: 'status', header: 'Status' },
          {
            key: 'actions', header: 'Actions',
            render: (v) => (
              <div className="d-flex gap-1">
                <button className="btn btn-outline-success btn-sm" onClick={() => setVolunteers((p) => p.map((x) => (x.id === v.id ? { ...x, status: 'APPROVED' } : x)))}>Approve</button>
                <button className="btn btn-outline-danger btn-sm" onClick={() => setVolunteers((p) => p.filter((x) => x.id !== v.id))}>Delete</button>
              </div>
            )
          }
        ]}
        rows={volunteers}
      />
    </div>
  );
}

export function AdminNews() {
  const { news, setNews } = useAuth();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Latest News');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setNews((prev) => [
      { id: Date.now(), slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title, category, date: new Date().toISOString().slice(0, 10), summary: title, content: title, imageUrl: '/images/volunteering/volunteers-helping.jpg' },
      ...prev
    ]);
    setTitle('');
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">News &amp; Media Management</h3>
      <form className="card ngo-card p-3 mb-4" onSubmit={handleAdd}>
        <div className="row g-2">
          <div className="col-md-6"><input className="form-control" placeholder="Article Headline" required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="col-md-4"><input className="form-control" value={category} onChange={(e) => setCategory(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-ngo-primary w-100">+ Publish</button></div>
        </div>
      </form>
      <DataTable
        columns={[
          { key: 'title', header: 'Headline' },
          { key: 'category', header: 'Category' },
          { key: 'date', header: 'Date' },
          {
            key: 'actions', header: 'Actions',
            render: (n) => <button className="btn btn-outline-danger btn-sm" onClick={() => setNews((p) => p.filter((x) => x.id !== n.id))}>Delete</button>
          }
        ]}
        rows={news}
      />
    </div>
  );
}

export function AdminSimpleSection({ title, description, items = [], onDelete }) {
  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-2">{title}</h3>
      <p className="text-muted mb-4">{description}</p>
      {items.length > 0 ? (
        <DataTable
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'label', header: 'Details', render: (x) => x.organisationName || x.name || x.email || x.title || x.label },
            {
              key: 'actions', header: 'Actions',
              render: (x) => onDelete ? <button className="btn btn-outline-danger btn-sm" onClick={() => onDelete(x.id)}>Delete</button> : null
            }
          ]}
          rows={items}
        />
      ) : (
        <div className="card ngo-card p-4 text-muted">No pending records in this module yet.</div>
      )}
    </div>
  );
}

export function AdminHelpRequests() {
  const { requests, setRequests, recordAudit } = useAuth();
  const updateStatus = (id, status) => {
    setRequests((items) => items.map((item) => item.id === id ? { ...item, status } : item));
    recordAudit?.('HELP_REQUEST_STATUS_UPDATED', 'HelpRequest', `Updated public help request ${id} to ${status}.`);
  };
  return <div><SectionHeader eyebrow="Case management" title="Help Request Management" description="Verify, publish, prioritize, and complete assistance requests without exposing private applicant information." /><DataTable columns={[{ key: 'title', header: 'Request' }, { key: 'category', header: 'Category' }, { key: 'location', header: 'Location' }, { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> }, { key: 'actions', header: 'Actions', render: (item) => <div className="d-flex gap-2 flex-wrap"><select className="form-select form-select-sm" value={item.status} onChange={(e) => updateStatus(item.id, e.target.value)}>{REQUEST_STATUSES.map((status) => <option key={status}>{status}</option>)}</select><button className="btn btn-outline-danger btn-sm" onClick={() => setRequests((items) => items.filter((entry) => entry.id !== item.id))}>Archive</button></div> }]} rows={requests} /></div>;
}

export function AdminAssistanceRequests() {
  const { assistanceRequests, setAssistanceRequests, recordAudit } = useAuth();
  const updateIntakeStatus = (id, status, note) => {
    setAssistanceRequests((items) => items.map((entry) => (
      entry.id === id
        ? { ...entry, status, updates: [...(entry.updates || []), note] }
        : entry
    )));
    recordAudit?.('ASSISTANCE_STATUS_UPDATED', 'AssistanceRequest', `Updated intake ${id} to ${status}.`);
  };
  return <div><SectionHeader eyebrow="Applicant intake" title="Direct Assistance Requests" description="Review requests submitted through the public assistance form. Approve only after contact and document verification." /><DataTable columns={[{ key: 'referenceNumber', header: 'Reference', render: (item) => <code>{item.referenceNumber || item.id}</code> }, { key: 'fullName', header: 'Applicant' }, { key: 'category', header: 'Category' }, { key: 'district', header: 'District' }, { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> }, { key: 'actions', header: 'Actions', render: (item) => <div className="d-flex gap-2 flex-wrap"><button className="btn btn-outline-success btn-sm" onClick={() => updateIntakeStatus(item.id, 'UNDER_REVIEW', 'Reviewed by trust coordinator.')}>Review</button><button className="btn btn-outline-primary btn-sm" onClick={() => updateIntakeStatus(item.id, 'VERIFIED', 'Verified by trust team.')}>Verify</button><button className="btn btn-outline-danger btn-sm" onClick={() => updateIntakeStatus(item.id, 'REJECTED', 'Closed after verification review.')}>Reject</button></div> }]} rows={assistanceRequests} /></div>;
}
