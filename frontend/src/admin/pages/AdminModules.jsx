import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { REQUEST_STATUSES } from '../../data/helpData';
import { sanitizeImageUrl } from '../../utils/security';
import { supabaseDataService } from '../../services/supabaseDataService';

function SectionHeader({ eyebrow, title, description }) {
  return <div className="mb-4"><span className="admin-eyebrow">{eyebrow}</span><h3 className="fw-bold text-ngo-primary mb-1">{title}</h3><p className="text-muted mb-0">{description}</p></div>;
}

export function AdminGallery() {
  const { childrenPhotos, setChildrenPhotos } = useAuth();
  const [title, setTitle] = useState('');
  const [src, setSrc] = useState('');
  const [category, setCategory] = useState('Children');
  const [editingId, setEditingId] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);

  const savePhoto = async (e) => {
    e.preventDefault();
    setUploadError('');
    if (!title.trim() || !src.trim()) return;
    const safeSrc = sanitizeImageUrl(src, '');
    if (!safeSrc) {
      setUploadError('Please enter a valid relative (/images/...) or https:// image URL.');
      return;
    }
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveGalleryItem({
        id: editingId,
        title: title.trim(),
        src: safeSrc,
        category: category.trim() || 'General'
      });
      setChildrenPhotos((photos) => (
        editingId
          ? photos.map((photo) => (String(photo.id) === String(saved.id) ? saved : photo))
          : [saved, ...photos]
      ));
      setTitle('');
      setSrc('');
      setCategory('Children');
      setEditingId(null);
    } catch (saveError) {
      setUploadError(saveError.message || 'Could not save this gallery entry.');
    } finally {
      setSaving(false);
    }
  };

  const importPhotos = async (e) => {
    setUploadError('');
    const files = Array.from(e.target.files || []);
    const imported = [];
    const failures = [];
    setSaving(true);
    for (const file of files) {
      try {
        const { publicUrl } = await supabaseDataService.uploadAdminImage(file);
        const saved = await supabaseDataService.saveGalleryItem({
          title: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
          src: publicUrl,
          category: 'Imported'
        });
        imported.push(saved);
      } catch (uploadFailure) {
        failures.push(`${file.name}: ${uploadFailure.message || 'upload failed'}`);
      }
    }
    if (imported.length) setChildrenPhotos((photos) => [...imported, ...photos]);
    setUploadError(failures.join(' '));
    setSaving(false);
    e.target.value = '';
  };

  const removePhoto = async (id) => {
    setUploadError('');
    setSaving(true);
    try {
      await supabaseDataService.deleteGalleryItem(id);
      setChildrenPhotos((photos) => photos.filter((photo) => String(photo.id) !== String(id)));
    } catch (deleteError) {
      setUploadError(deleteError.message || 'Could not remove this gallery entry.');
    } finally {
      setSaving(false);
    }
  };

  return <div>
    <SectionHeader eyebrow="Content studio" title="Children Photo Management" description="Add, edit, and remove shared gallery entries. Imported images are stored in Supabase Storage." />
    {uploadError && <div className="alert alert-danger py-2 small">{uploadError}</div>}
    <div className="row g-4 mb-4">
      <div className="col-lg-7"><div className="card ngo-card p-4 h-100 admin-action-card"><div className="d-flex gap-3 align-items-start mb-3"><span className="admin-card-icon">＋</span><div><h5 className="fw-bold mb-1">{editingId ? 'Edit photo entry' : 'Create a photo entry'}</h5><p className="text-muted small mb-0">Add a hosted image with a clear caption.</p></div></div><form onSubmit={savePhoto}><label className="form-label small fw-semibold w-100">Photo title<input className="form-control mt-1 mb-2" value={title} onChange={(e) => setTitle(e.target.value)} required /></label><label className="form-label small fw-semibold w-100">Image URL<input className="form-control mt-1 mb-2" type="text" placeholder="https://... or /images/..." value={src} onChange={(e) => setSrc(e.target.value)} required /></label><label className="form-label small fw-semibold w-100">Category<input className="form-control mt-1 mb-3" value={category} onChange={(e) => setCategory(e.target.value)} /></label><button className="btn btn-ngo-primary" disabled={saving}>{editingId ? 'Save changes' : 'Add photo to gallery'}</button>{editingId && <button type="button" className="btn btn-outline-secondary ms-2" onClick={() => { setEditingId(null); setTitle(''); setSrc(''); }}>Cancel</button>}</form></div></div>
      <div className="col-lg-5"><div className="card ngo-card p-4 h-100 admin-action-card"><div className="d-flex gap-3 align-items-start mb-3"><span className="admin-card-icon admin-card-icon--teal">↑</span><div><h5 className="fw-bold mb-1">Import photos</h5><p className="text-muted small mb-0">Select one or more JPG, PNG, or WEBP files up to 5 MB each.</p></div></div><label className="upload-dropzone"><input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={saving} onChange={importPhotos} /> <span className="fw-semibold">{saving ? 'Uploading…' : 'Choose photos to import'}</span><small className="d-block text-muted mt-1">Captions use each filename</small></label></div></div>
    </div>
    <div className="d-flex justify-content-between align-items-end mb-3"><div><span className="admin-eyebrow">Current collection</span><h4 className="fw-bold text-ngo-primary mb-0">Children’s photos <span className="badge bg-ngo-secondary ms-2">{childrenPhotos.length}</span></h4></div></div>
    <div className="row g-4">{childrenPhotos.map((photo) => <div className="col-sm-6 col-xl-4" key={photo.id}><div className="card ngo-card overflow-hidden h-100"><img src={photo.src} alt={photo.title} className="admin-photo-preview" /><div className="p-3"><div className="small text-ngo-secondary fw-semibold text-uppercase">{photo.category}</div><h6 className="fw-bold mb-3">{photo.title}</h6><button className="btn btn-outline-primary btn-sm me-2" disabled={saving} onClick={() => { setEditingId(photo.id); setTitle(photo.title); setSrc(photo.src); setCategory(photo.category || 'General'); }}>Edit</button><button className="btn btn-outline-danger btn-sm" disabled={saving} onClick={() => removePhoto(photo.id)}>Remove</button></div></div></div>)}</div>
  </div>;
}

export function AdminImpactContent() {
  const { impactStats, setImpactStats, stories, setStories } = useAuth();
  const [metric, setMetric] = useState({ label: '', value: '', suffix: '+' });
  const [achievement, setAchievement] = useState({ title: '', summary: '' });
  const [editingMetric, setEditingMetric] = useState(null);
  const [editingStory, setEditingStory] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const saveMetric = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const item = {
        ...(editingMetric || {}),
        label: metric.label.trim(),
        metricValue: Number(metric.value),
        displaySuffix: metric.suffix === 'none' ? '' : metric.suffix
      };
      const saved = editingMetric
        ? await supabaseDataService.updateImpactStatistic(item)
        : await supabaseDataService.createImpactStatistic({
            ...item,
            metricKey: `${Date.now()}-${metric.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
          });
      setImpactStats((items) => (
        editingMetric
          ? items.map((entry) => (String(entry.id) === String(saved.id) ? saved : entry))
          : [saved, ...items]
      ));
      setMetric({ label: '', value: '', suffix: '+' });
      setEditingMetric(null);
    } catch (saveError) {
      setError(saveError.message || 'Could not save this impact statistic.');
    } finally {
      setSaving(false);
    }
  };

  const removeMetric = async (item) => {
    setError('');
    try {
      await supabaseDataService.deleteImpactStatistic(item.id);
      setImpactStats((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
    } catch (deleteError) {
      setError(deleteError.message || 'Could not remove this impact statistic.');
    }
  };

  const saveAchievement = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSuccessStory({
        ...(editingStory || {}),
        title: achievement.title.trim(),
        summary: achievement.summary.trim(),
        location: editingStory?.location || '',
        imageUrl: editingStory?.imageUrl || '',
        published: editingStory?.published !== false
      });
      setStories((items) => (
        editingStory
          ? items.map((entry) => (String(entry.id) === String(saved.id) ? saved : entry))
          : [saved, ...items]
      ));
      setAchievement({ title: '', summary: '' });
      setEditingStory(null);
    } catch (saveError) {
      setError(saveError.message || 'Could not save this achievement.');
    } finally {
      setSaving(false);
    }
  };

  const removeAchievement = async (item) => {
    setError('');
    try {
      await supabaseDataService.deleteSuccessStory(item.id);
      setStories((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
    } catch (deleteError) {
      setError(deleteError.message || 'Could not remove this achievement.');
    }
  };

  return <div><SectionHeader eyebrow="Impact content" title="Information & Achievements" description="Keep the organisation’s verified numbers and community achievements clear, current, and ready to publish." />
    {error && <div className="alert alert-danger py-2">{error}</div>}
    <div className="row g-4 mb-4">
      <div className="col-xl-6">
        <div className="card ngo-card p-4 h-100 admin-action-card">
          <div className="d-flex gap-3 align-items-start mb-3"><span className="admin-card-icon">#</span><div><h5 className="fw-bold mb-1">Impact information</h5><p className="text-muted small mb-0">Add or update a verified metric for the public impact strip.</p></div></div>
          <form onSubmit={saveMetric}>
            <label className="form-label small fw-semibold w-100">Metric name<input className="form-control mt-1" value={metric.label} onChange={(e) => setMetric({ ...metric, label: e.target.value })} required /></label>
            <div className="row g-2">
              <div className="col-md-8"><label className="form-label small fw-semibold w-100">Value<input type="number" min="0" step="1" className="form-control mt-1" value={metric.value} onChange={(e) => setMetric({ ...metric, value: e.target.value })} required /></label></div>
              <div className="col-md-4"><label className="form-label small fw-semibold w-100">Suffix<select className="form-select mt-1" value={metric.suffix} onChange={(e) => setMetric({ ...metric, suffix: e.target.value })}><option value="+">+</option><option value="none">None</option></select></label></div>
            </div>
            <button className="btn btn-ngo-primary mt-2" disabled={saving}>{editingMetric ? 'Save changes' : 'Add information'}</button>
            {editingMetric && <button type="button" className="btn btn-outline-secondary mt-2 ms-2" onClick={() => { setEditingMetric(null); setMetric({ label: '', value: '', suffix: '+' }); }}>Cancel</button>}
          </form>
          <div className="admin-list mt-4">{impactStats.map((item) => <div className="admin-list-row" key={item.id || item.metricKey}><span>{item.label}</span><strong>{item.metricValue}{item.displaySuffix}</strong><div className="d-flex gap-2"><button type="button" className="btn btn-link p-0" onClick={() => { setEditingMetric(item); setMetric({ label: item.label, value: String(item.metricValue), suffix: item.displaySuffix || 'none' }); }}>Edit</button><button type="button" className="btn btn-link text-danger p-0" onClick={() => removeMetric(item)}>Remove</button></div></div>)}</div>
        </div>
      </div>
      <div className="col-xl-6">
        <div className="card ngo-card p-4 h-100 admin-action-card">
          <div className="d-flex gap-3 align-items-start mb-3"><span className="admin-card-icon admin-card-icon--gold">★</span><div><h5 className="fw-bold mb-1">Achievement highlights</h5><p className="text-muted small mb-0">Share concise, evidence-based outcomes and milestones.</p></div></div>
          <form onSubmit={saveAchievement}>
            <label className="form-label small fw-semibold w-100">Achievement title<input className="form-control mt-1 mb-2" value={achievement.title} onChange={(e) => setAchievement({ ...achievement, title: e.target.value })} required /></label>
            <label className="form-label small fw-semibold w-100">Verified outcome<textarea className="form-control mt-1 mb-3" rows="3" value={achievement.summary} onChange={(e) => setAchievement({ ...achievement, summary: e.target.value })} required /></label>
            <button className="btn btn-ngo-primary" disabled={saving}>{editingStory ? 'Save changes' : 'Add achievement'}</button>
            {editingStory && <button type="button" className="btn btn-outline-secondary ms-2" onClick={() => { setEditingStory(null); setAchievement({ title: '', summary: '' }); }}>Cancel</button>}
          </form>
          <div className="admin-list mt-4">{stories.map((item) => <div className="admin-story-row" key={item.id}><div><strong>{item.title}</strong><p className="small text-muted mb-0">{item.summary}</p></div><div className="d-flex gap-2"><button type="button" className="btn btn-link p-0" onClick={() => { setEditingStory(item); setAchievement({ title: item.title, summary: item.summary }); }}>Edit</button><button type="button" className="btn btn-link text-danger p-0" onClick={() => removeAchievement(item)}>Remove</button></div></div>)}</div>
        </div>
      </div>
    </div>
  </div>;
}

export function AdminProgrammes() {
  const { programmes, setProgrammes } = useAuth();
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError('');
    setSaving(true);
    try {
      const saved = await supabaseDataService.createProgramme({
        slug: title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        title: title.trim(),
        shortDescription: shortDescription.trim(),
        heroImageUrl: '/images/community/community-food-support.jpg'
      });
      setProgrammes((prev) => [saved, ...prev]);
      setTitle('');
      setShortDescription('');
    } catch (saveError) {
      setError(saveError.message || 'Could not add this programme.');
    } finally {
      setSaving(false);
    }
  };

  const removeProgramme = async (item) => {
    setError('');
    try {
      await supabaseDataService.deleteProgramme(item.id);
      setProgrammes((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this programme.');
    }
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">Programme Management</h3>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form className="card ngo-card p-3 mb-4" onSubmit={handleAdd}>
        <div className="row g-2">
          <div className="col-md-4"><input className="form-control" placeholder="Programme Title" required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="col-md-6"><input className="form-control" placeholder="Short Description" required value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-ngo-primary w-100" disabled={saving}>+ Add</button></div>
        </div>
      </form>
      <DataTable
        columns={[
          { key: 'title', header: 'Programme' },
          { key: 'shortDescription', header: 'Summary' },
          {
            key: 'actions', header: 'Actions',
            render: (r) => <button className="btn btn-outline-danger btn-sm" onClick={() => removeProgramme(r)}>Delete</button>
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
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    setError('');
    setSaving(true);
    try {
      const normalizedCode = code.trim().toUpperCase();
      const saved = await supabaseDataService.createInstitution({
        code: normalizedCode,
        slug: normalizedCode.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: name.trim(),
        tagline: 'Specialised NGO Institution',
        location: 'Tamil Nadu'
      });
      setInstitutions((prev) => [saved, ...prev]);
      setCode('');
      setName('');
    } catch (saveError) {
      setError(saveError.message || 'Could not add this institution.');
    } finally {
      setSaving(false);
    }
  };

  const removeInstitution = async (item) => {
    setError('');
    try {
      await supabaseDataService.deleteInstitution(item.id);
      setInstitutions((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this institution.');
    }
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">Institution Management</h3>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form className="card ngo-card p-3 mb-4" onSubmit={handleAdd}>
        <div className="row g-2">
          <div className="col-md-3"><input className="form-control" placeholder="Code (e.g. CEDIS)" required value={code} onChange={(e) => setCode(e.target.value)} /></div>
          <div className="col-md-7"><input className="form-control" placeholder="Institution Full Name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-ngo-primary w-100" disabled={saving}>+ Add</button></div>
        </div>
      </form>
      <DataTable
        columns={[
          { key: 'code', header: 'Code' },
          { key: 'name', header: 'Institution Name' },
          { key: 'location', header: 'Location' },
          {
            key: 'actions', header: 'Actions',
            render: (r) => <button className="btn btn-outline-danger btn-sm" onClick={() => removeInstitution(r)}>Delete</button>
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
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError('');
    setSaving(true);
    try {
      const cleanTitle = title.trim();
      const saved = await supabaseDataService.createCampaign({
        slug: `${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now()}`,
        title: cleanTitle,
        programme: programme.trim(),
        summary: summary.trim() || cleanTitle,
        goalAmount: Number(goalAmount || 100000),
        status: 'ACTIVE',
        featured: false,
        imageUrl: sanitizeImageUrl(imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')
      });
      setCampaigns((prev) => [saved, ...prev]);
      setTitle('');
      setSummary('');
      setGoalAmount('');
    } catch (saveError) {
      setError(saveError.message || 'Could not add this campaign.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing?.title?.trim()) return;
    setError('');
    setSaving(true);
    try {
      const updated = await supabaseDataService.updateCampaign({
        ...editing,
        title: editing.title.trim(),
        summary: editing.summary?.trim() || editing.title.trim(),
        goalAmount: Number(editing.goalAmount || 0)
      });
      setCampaigns((prev) => prev.map((item) => (
        String(item.id) === String(updated.id) ? updated : item
      )));
      setEditing(null);
    } catch (saveError) {
      setError(saveError.message || 'Could not update this campaign.');
    } finally {
      setSaving(false);
    }
  };

  const removeCampaign = async (item) => {
    setError('');
    try {
      await supabaseDataService.deleteCampaign(item.id);
      setCampaigns((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this campaign.');
    }
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">Campaign Management</h3>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form className="card ngo-card p-3 mb-4" onSubmit={handleAdd}>
        <div className="row g-2">
          <div className="col-md-4"><input className="form-control" placeholder="Campaign Title" required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="col-md-3"><input className="form-control" placeholder="Programme" value={programme} onChange={(e) => setProgramme(e.target.value)} /></div>
          <div className="col-md-3"><input type="number" className="form-control" placeholder="Goal Amount (₹)" required value={goalAmount} onChange={(e) => setGoalAmount(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-ngo-primary w-100" disabled={saving}>+ Add</button></div>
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
            <div className="col-md-3"><div className="small text-muted mt-4">Raised total is calculated from verified donations and cannot be edited here.</div></div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold w-100">Image URL<input className="form-control mt-1" value={editing.imageUrl || ''} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} /></label>
            </div>
            <div className="col-12 d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div className="form-check">
                <input id="campaignFeaturedCheck" type="checkbox" className="form-check-input" checked={Boolean(editing.featured)} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} />
                <label htmlFor="campaignFeaturedCheck" className="form-check-label small fw-semibold">Featured campaign</label>
              </div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-ngo-primary" disabled={saving}>Save campaign</button>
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
                <button className="btn btn-outline-danger btn-sm" onClick={() => removeCampaign(r)}>Delete</button>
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
  const { donations, recordAudit, lookupPaymentsByUniqueId } = useAuth();
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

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
      <div className="alert alert-info py-2 small">
        Payment records are read-only here. Verify or reconcile transactions through the trusted payment backend; this screen does not modify payment status or amounts.
      </div>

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
          { key: 'status', header: 'Status' }
        ]}
        rows={donations}
      />
    </div>
  );
}

export function AdminVolunteers() {
  const { volunteers, setVolunteers } = useAuth();
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  const updateStatus = async (item, status) => {
    setError('');
    setSavingId(item.id);
    try {
      const saved = await supabaseDataService.updateVolunteerStatus(item.id, status);
      setVolunteers((items) => items.map((entry) => (
        String(entry.id) === String(saved.id) ? saved : entry
      )));
    } catch (saveError) {
      setError(saveError.message || 'Could not update this volunteer application.');
    } finally {
      setSavingId(null);
    }
  };

  const removeVolunteer = async (item) => {
    setError('');
    setSavingId(item.id);
    try {
      await supabaseDataService.deleteVolunteer(item.id);
      setVolunteers((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this volunteer application.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">Volunteer Management</h3>
      {error && <div className="alert alert-danger py-2">{error}</div>}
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
                <button className="btn btn-outline-success btn-sm" disabled={savingId === v.id} onClick={() => updateStatus(v, 'APPROVED')}>Approve</button>
                <button className="btn btn-outline-secondary btn-sm" disabled={savingId === v.id} onClick={() => updateStatus(v, 'REJECTED')}>Reject</button>
                <button className="btn btn-outline-danger btn-sm" disabled={savingId === v.id} onClick={() => removeVolunteer(v)}>Delete</button>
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
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError('');
    setSaving(true);
    try {
      const cleanTitle = title.trim();
      const saved = await supabaseDataService.createNews({
        slug: `${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now()}`,
        title: cleanTitle,
        category: category.trim() || 'Latest News',
        summary: cleanTitle,
        content: cleanTitle,
        imageUrl: '/images/volunteering/volunteers-helping.jpg',
        published: true
      });
      setNews((prev) => [saved, ...prev]);
      setTitle('');
    } catch (saveError) {
      setError(saveError.message || 'Could not publish this news article.');
    } finally {
      setSaving(false);
    }
  };

  const removeNews = async (item) => {
    setError('');
    try {
      await supabaseDataService.deleteNews(item.id);
      setNews((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this news article.');
    }
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-3">News &amp; Media Management</h3>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form className="card ngo-card p-3 mb-4" onSubmit={handleAdd}>
        <div className="row g-2">
          <div className="col-md-6"><input className="form-control" placeholder="Article Headline" required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="col-md-4"><input className="form-control" value={category} onChange={(e) => setCategory(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-ngo-primary w-100" disabled={saving}>+ Publish</button></div>
        </div>
      </form>
      <DataTable
        columns={[
          { key: 'title', header: 'Headline' },
          { key: 'category', header: 'Category' },
          { key: 'date', header: 'Date' },
          {
            key: 'actions', header: 'Actions',
            render: (n) => <button className="btn btn-outline-danger btn-sm" onClick={() => removeNews(n)}>Delete</button>
          }
        ]}
        rows={news}
      />
    </div>
  );
}

export function AdminSimpleSection({ title, description, items = [], onDelete }) {
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (id) => {
    setError('');
    setDeletingId(id);
    try {
      await onDelete(id);
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this record.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <h3 className="fw-bold text-ngo-primary mb-2">{title}</h3>
      <p className="text-muted mb-4">{description}</p>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      {items.length > 0 ? (
        <DataTable
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'label', header: 'Details', render: (x) => x.organisationName || x.name || x.email || x.title || x.label },
            {
              key: 'actions', header: 'Actions',
              render: (x) => onDelete ? <button className="btn btn-outline-danger btn-sm" disabled={deletingId === x.id} onClick={() => handleDelete(x.id)}>Delete</button> : null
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
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const updateStatus = async (id, status) => {
    setError('');
    setSavingId(id);
    try {
      const saved = await supabaseDataService.updateHelpRequestStatus(id, status);
      setRequests((items) => items.map((item) => String(item.id) === String(id) ? saved : item));
      recordAudit?.('HELP_REQUEST_STATUS_UPDATED', 'HelpRequest', `Updated public help request ${id} to ${status}.`);
    } catch (saveError) {
      setError(saveError.message || 'Could not update this help request.');
    } finally {
      setSavingId(null);
    }
  };
  return <div><SectionHeader eyebrow="Case management" title="Help Request Management" description="Verify, publish, prioritize, and complete assistance requests without exposing private applicant information." />{error && <div className="alert alert-danger py-2">{error}</div>}<DataTable columns={[{ key: 'title', header: 'Request' }, { key: 'category', header: 'Category' }, { key: 'location', header: 'Location' }, { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> }, { key: 'actions', header: 'Actions', render: (item) => <div className="d-flex gap-2 flex-wrap"><select className="form-select form-select-sm" value={item.status} disabled={savingId === item.id} onChange={(e) => updateStatus(item.id, e.target.value)}>{[...REQUEST_STATUSES, ...(REQUEST_STATUSES.includes(item.status) ? [] : [item.status])].map((status) => <option key={status}>{status}</option>)}</select><button className="btn btn-outline-danger btn-sm" disabled={savingId === item.id || item.status === 'ARCHIVED'} onClick={() => updateStatus(item.id, 'ARCHIVED')}>Archive</button></div> }]} rows={requests} /></div>;
}

export function AdminAssistanceRequests() {
  const { assistanceRequests, setAssistanceRequests, recordAudit } = useAuth();
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const updateIntakeStatus = async (item, status, note) => {
    setError('');
    setSavingId(item.id);
    try {
      const saved = await supabaseDataService.updateAssistanceRequestStatus(item.id, status, note, item.updates || []);
      setAssistanceRequests((items) => items.map((entry) => String(entry.id) === String(item.id) ? saved : entry));
      recordAudit?.('ASSISTANCE_STATUS_UPDATED', 'AssistanceRequest', `Updated intake ${item.id} to ${status}.`);
    } catch (saveError) {
      setError(saveError.message || 'Could not update this assistance request.');
    } finally {
      setSavingId(null);
    }
  };
  return <div><SectionHeader eyebrow="Applicant intake" title="Direct Assistance Requests" description="Review requests submitted through the public assistance form. Approve only after contact and document verification." />{error && <div className="alert alert-danger py-2">{error}</div>}<DataTable columns={[{ key: 'referenceNumber', header: 'Reference', render: (item) => <code>{item.referenceNumber || item.id}</code> }, { key: 'fullName', header: 'Applicant' }, { key: 'category', header: 'Category' }, { key: 'district', header: 'District' }, { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> }, { key: 'actions', header: 'Actions', render: (item) => <div className="d-flex gap-2 flex-wrap"><button className="btn btn-outline-success btn-sm" disabled={savingId === item.id} onClick={() => updateIntakeStatus(item, 'UNDER_REVIEW', 'Reviewed by trust coordinator.')}>Review</button><button className="btn btn-outline-primary btn-sm" disabled={savingId === item.id} onClick={() => updateIntakeStatus(item, 'VERIFIED', 'Verified by trust team.')}>Verify</button><button className="btn btn-outline-danger btn-sm" disabled={savingId === item.id} onClick={() => updateIntakeStatus(item, 'REJECTED', 'Closed after verification review.')}>Reject</button></div> }]} rows={assistanceRequests} /></div>;
}
