import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import DataTable from '../components/DataTable';
import ImageInput from '../components/ImageInput';
import StatusBadge from '../../components/common/StatusBadge';
import { REQUEST_STATUSES } from '../../data/helpData';
import { URGENT_DONATION_REQUIREMENTS } from '../../data/platformData';
import { sanitizeImageUrl, sanitizeNavigationLink } from '../../utils/security';
import { adminService } from '../../services/adminService';
import { supabaseDataService } from '../../services/supabaseDataService';
import { downloadPaymentsExcelWorkbook } from '../../utils/adminReportWorkbook';

function SectionHeader({ eyebrow, title, description }) {
  return (
    <div className="mb-4">
      <span className="admin-eyebrow">{eyebrow}</span>
      <h3 className="fw-bold text-ngo-primary mb-1">{title}</h3>
      <p className="text-muted mb-0">{description}</p>
    </div>
  );
}

const makeSlug = (text) => String(text || '')
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '') || `item-${Date.now()}`;

const categoryToKey = (cat = '') => {
  const lower = String(cat).toLowerCase();
  if (lower.includes('medical')) return 'medical';
  if (lower.includes('education') || lower.includes('school')) return 'education';
  if (lower.includes('food') || lower.includes('nutrition')) return 'food';
  if (lower.includes('emergency') || lower.includes('shelter')) return 'emergency';
  return 'family';
};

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

  return (
    <div>
      <SectionHeader
        eyebrow="Website & Media · /gallery"
        title="Photo Gallery Management"
        description="Add, edit, upload, and delete photos displayed on the public Photo Gallery page."
      />
      {uploadError && <div className="alert alert-danger py-2 small">{uploadError}</div>}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card ngo-card p-4 h-100 admin-action-card">
            <div className="d-flex gap-3 align-items-start mb-3">
              <span className="admin-card-icon">＋</span>
              <div>
                <h5 className="fw-bold mb-1">{editingId ? 'Edit photo entry' : 'Create a photo entry'}</h5>
                <p className="text-muted small mb-0">Add an image URL, pick from the library, or upload directly.</p>
              </div>
            </div>
            <form onSubmit={savePhoto}>
              <label className="form-label small fw-semibold w-100">
                Photo title *
                <input className="form-control mt-1 mb-2" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </label>
              <ImageInput label="Photo Image *" value={src} onChange={setSrc} onError={setUploadError} />
              <label className="form-label small fw-semibold w-100">
                Category
                <input className="form-control mt-1 mb-3" value={category} onChange={(e) => setCategory(e.target.value)} />
              </label>
              <button className="btn btn-ngo-primary" disabled={saving}>{editingId ? 'Save changes' : 'Add photo to gallery'}</button>
              {editingId && (
                <button type="button" className="btn btn-outline-secondary ms-2" onClick={() => { setEditingId(null); setTitle(''); setSrc(''); }}>
                  Cancel
                </button>
              )}
            </form>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card ngo-card p-4 h-100 admin-action-card">
            <div className="d-flex gap-3 align-items-start mb-3">
              <span className="admin-card-icon admin-card-icon--teal">↑</span>
              <div>
                <h5 className="fw-bold mb-1">Bulk import photos</h5>
                <p className="text-muted small mb-0">Select one or more JPG, PNG, or WEBP files up to 5 MB each.</p>
              </div>
            </div>
            <label className="upload-dropzone">
              <input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={saving} onChange={importPhotos} />
              <span className="fw-semibold">{saving ? 'Uploading…' : 'Choose photos to import'}</span>
              <small className="d-block text-muted mt-1">Captions use each filename</small>
            </label>
          </div>
        </div>
      </div>
      <div className="d-flex justify-content-between align-items-end mb-3">
        <div>
          <span className="admin-eyebrow">Current collection</span>
          <h4 className="fw-bold text-ngo-primary mb-0">
            Gallery Photos <span className="badge bg-ngo-secondary ms-2">{childrenPhotos.length}</span>
          </h4>
        </div>
      </div>
      <div className="row g-4">
        {childrenPhotos.map((photo) => (
          <div className="col-sm-6 col-xl-4" key={photo.id}>
            <div className="card ngo-card overflow-hidden h-100">
              <img src={photo.src} alt={photo.title} className="admin-photo-preview" />
              <div className="p-3">
                <div className="small text-ngo-secondary fw-semibold text-uppercase">{photo.category}</div>
                <h6 className="fw-bold mb-3">{photo.title}</h6>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm me-2"
                  disabled={saving}
                  onClick={() => { setEditingId(photo.id); setTitle(photo.title); setSrc(photo.src); setCategory(photo.category || 'General'); }}
                >
                  Edit
                </button>
                <button type="button" className="btn btn-outline-danger btn-sm" disabled={saving} onClick={() => removePhoto(photo.id)}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminImpactContent({ embedded = false }) {
  const { impactStats, setImpactStats, stories, setStories, recordAudit } = useAuth();
  const [metric, setMetric] = useState({ label: '', value: '', suffix: '+' });
  const [achievement, setAchievement] = useState({
    title: '',
    summary: '',
    location: '',
    imageUrl: '/images/thisaigal/thisaigal_community_outreach1.jpeg',
    published: true
  });
  const [editingMetric, setEditingMetric] = useState(null);
  const [editingStory, setEditingStory] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const resetMetricForm = () => {
    setEditingMetric(null);
    setMetric({ label: '', value: '', suffix: '+' });
  };

  const resetStoryForm = () => {
    setEditingStory(null);
    setAchievement({
      title: '',
      summary: '',
      location: '',
      imageUrl: '/images/thisaigal/thisaigal_community_outreach1.jpeg',
      published: true
    });
  };

  const saveMetric = async (e) => {
    e.preventDefault();
    if (!metric.label.trim()) return;
    setError('');
    setMessage('');
    setSaving(true);
    const isEditing = Boolean(editingMetric);
    try {
      const item = {
        ...(editingMetric || {}),
        label: metric.label.trim(),
        metricValue: Number(metric.value || 0),
        displaySuffix: metric.suffix === 'none' ? '' : metric.suffix
      };
      const saved = isEditing
        ? await supabaseDataService.updateImpactStatistic(item)
        : await supabaseDataService.createImpactStatistic({
            ...item,
            metricKey: `${Date.now()}-${metric.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}`
          });
      setImpactStats((items) => (
        isEditing
          ? items.map((entry) => (
              (saved.id && entry.id && String(entry.id) === String(saved.id))
              || (!entry.id && entry.metricKey === saved.metricKey)
                ? saved
                : entry
            ))
          : [...items, saved]
      ));
      recordAudit?.(isEditing ? 'IMPACT_METRIC_UPDATED' : 'IMPACT_METRIC_CREATED', 'ImpactStatistics', `${saved.label}: ${saved.metricValue}${saved.displaySuffix || ''}`);
      resetMetricForm();
      setMessage(isEditing ? `Updated metric "${saved.label}".` : `Added metric "${saved.label}".`);
    } catch (saveError) {
      setError(saveError.message || 'Could not save this impact statistic.');
    } finally {
      setSaving(false);
    }
  };

  const removeMetric = async (item) => {
    if (!window.confirm(`Delete impact metric "${item.label}" (${item.metricValue}${item.displaySuffix || ''})?`)) return;
    setError('');
    setMessage('');
    try {
      await supabaseDataService.deleteImpactStatistic(item);
      setImpactStats((items) => items.filter((entry) => (
        item.id ? String(entry.id) !== String(item.id) : entry.metricKey !== item.metricKey
      )));
      if (editingMetric && ((item.id && String(editingMetric.id) === String(item.id)) || (!item.id && editingMetric.metricKey === item.metricKey))) {
        resetMetricForm();
      }
      recordAudit?.('IMPACT_METRIC_DELETED', 'ImpactStatistics', `Deleted metric ${item.label}.`);
      setMessage(`Deleted metric "${item.label}".`);
    } catch (deleteError) {
      setError(deleteError.message || 'Could not remove this impact statistic.');
    }
  };

  const saveAchievement = async (e) => {
    e.preventDefault();
    if (!achievement.title.trim() || !achievement.summary.trim()) return;
    setError('');
    setMessage('');
    setSaving(true);
    const isEditing = Boolean(editingStory?.id);
    try {
      const saved = await supabaseDataService.saveSuccessStory({
        ...(editingStory || {}),
        title: achievement.title.trim(),
        summary: achievement.summary.trim(),
        location: achievement.location.trim(),
        imageUrl: sanitizeImageUrl(achievement.imageUrl, '/images/thisaigal/thisaigal_community_outreach1.jpeg'),
        published: achievement.published !== false
      });
      setStories((items) => (
        isEditing
          ? items.map((entry) => (String(entry.id) === String(saved.id) ? saved : entry))
          : [saved, ...items]
      ));
      recordAudit?.(isEditing ? 'STORY_UPDATED' : 'STORY_CREATED', 'SuccessStories', saved.title);
      resetStoryForm();
      setMessage(isEditing ? `Updated story "${saved.title}".` : `Added story "${saved.title}".`);
    } catch (saveError) {
      setError(saveError.message || 'Could not save this success story.');
    } finally {
      setSaving(false);
    }
  };

  const removeAchievement = async (item) => {
    if (!window.confirm(`Delete success story "${item.title}"?`)) return;
    setError('');
    setMessage('');
    try {
      await supabaseDataService.deleteSuccessStory(item.id);
      setStories((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
      if (editingStory && String(editingStory.id) === String(item.id)) {
        resetStoryForm();
      }
      recordAudit?.('STORY_DELETED', 'SuccessStories', `Deleted story ${item.title}.`);
      setMessage(`Deleted story "${item.title}".`);
    } catch (deleteError) {
      setError(deleteError.message || 'Could not remove this story.');
    }
  };

  return (
    <div>
      {!embedded && (
        <SectionHeader
          eyebrow="Website & Media · Homepage & /impact"
          title="Impact Counters & Success Stories"
          description="Add, edit, update, or delete impact statistics and community success stories shown on the Homepage and Impact pages."
        />
      )}
      {message && <div className="alert alert-success py-2 small">{message}</div>}
      {error && <div className="alert alert-danger py-2 small">{error}</div>}
      <div className="row g-4 mb-4">
        <div className="col-xl-5">
          <div className="card ngo-card p-4 h-100 admin-action-card">
            <div className="d-flex gap-3 align-items-start mb-3">
              <span className="admin-card-icon">#</span>
              <div>
                <h5 className="fw-bold mb-1">Impact Statistics</h5>
                <p className="text-muted small mb-0">Add, edit, or delete counters in the public impact strip.</p>
              </div>
            </div>
            <form onSubmit={saveMetric}>
              <label className="form-label small fw-semibold w-100">
                Metric name *
                <input className="form-control mt-1" value={metric.label} onChange={(e) => setMetric({ ...metric, label: e.target.value })} placeholder="e.g. Lives Reached" required />
              </label>
              <div className="row g-2">
                <div className="col-md-7">
                  <label className="form-label small fw-semibold w-100">
                    Value *
                    <input type="number" min="0" step="1" className="form-control mt-1" value={metric.value} onChange={(e) => setMetric({ ...metric, value: e.target.value })} placeholder="14200" required />
                  </label>
                </div>
                <div className="col-md-5">
                  <label className="form-label small fw-semibold w-100">
                    Suffix
                    <select className="form-select mt-1" value={metric.suffix} onChange={(e) => setMetric({ ...metric, suffix: e.target.value })}>
                      <option value="+">+</option>
                      <option value="%">%</option>
                      <option value="K+">K+</option>
                      <option value="none">None</option>
                    </select>
                  </label>
                </div>
              </div>
              <div className="d-flex flex-wrap gap-2 mt-2">
                <button type="submit" className="btn btn-ngo-primary" disabled={saving}>
                  {saving ? 'Saving…' : editingMetric ? 'Save Metric Changes' : '+ Add Metric'}
                </button>
                {editingMetric && (
                  <button type="button" className="btn btn-outline-secondary" onClick={resetMetricForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
            <div className="mt-4 border-top pt-2">
              {impactStats.map((item) => {
                const isSelected = editingMetric && ((item.id && String(editingMetric.id) === String(item.id)) || (!item.id && editingMetric.metricKey === item.metricKey));
                return (
                  <div
                    className={`d-flex align-items-center justify-content-between gap-2 py-2 border-bottom ${isSelected ? 'bg-light px-2 rounded' : ''}`}
                    key={item.id || item.metricKey}
                  >
                    <div className="me-auto">
                      <div className="fw-semibold small">{item.label}</div>
                      <div className="fw-bold text-ngo-primary">
                        {Number(item.metricValue || 0).toLocaleString('en-IN')}{item.displaySuffix || ''}
                      </div>
                    </div>
                    <div className="d-flex gap-2 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => {
                          setError('');
                          setMessage('');
                          setEditingMetric(item);
                          setMetric({
                            label: item.label || '',
                            value: String(item.metricValue ?? 0),
                            suffix: item.displaySuffix || 'none'
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        disabled={saving}
                        onClick={() => removeMetric(item)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
              {impactStats.length === 0 && (
                <div className="text-muted small py-3 text-center">No metrics found. Add a metric above.</div>
              )}
            </div>
          </div>
        </div>

        <div className="col-xl-7">
          <div className="card ngo-card p-4 h-100 admin-action-card">
            <div className="d-flex gap-3 align-items-start mb-3">
              <span className="admin-card-icon admin-card-icon--gold">★</span>
              <div>
                <h5 className="fw-bold mb-1">Success Stories</h5>
                <p className="text-muted small mb-0">Add, edit, publish/hide, or delete real outcomes with location and image.</p>
              </div>
            </div>
            <form onSubmit={saveAchievement}>
              <div className="row g-2">
                <div className="col-md-7">
                  <label className="form-label small fw-semibold w-100">
                    Story title *
                    <input className="form-control mt-1" value={achievement.title} onChange={(e) => setAchievement({ ...achievement, title: e.target.value })} required />
                  </label>
                </div>
                <div className="col-md-5">
                  <label className="form-label small fw-semibold w-100">
                    Location
                    <input className="form-control mt-1" value={achievement.location} onChange={(e) => setAchievement({ ...achievement, location: e.target.value })} placeholder="Villuppuram, Tamil Nadu" />
                  </label>
                </div>
              </div>
              <label className="form-label small fw-semibold w-100">
                Verified outcome *
                <textarea className="form-control mt-1 mb-2" rows="3" value={achievement.summary} onChange={(e) => setAchievement({ ...achievement, summary: e.target.value })} required />
              </label>
              <ImageInput label="Story Image" value={achievement.imageUrl} onChange={(url) => setAchievement({ ...achievement, imageUrl: url })} onError={setError} previewHeight={95} />
              <div className="form-check my-2">
                <input
                  id="storyPublishedCheck"
                  type="checkbox"
                  className="form-check-input"
                  checked={achievement.published !== false}
                  onChange={(e) => setAchievement({ ...achievement, published: e.target.checked })}
                />
                <label htmlFor="storyPublishedCheck" className="form-check-label small fw-semibold">
                  Published on Homepage &amp; Stories page
                </label>
              </div>
              <div className="d-flex flex-wrap gap-2 mt-2">
                <button type="submit" className="btn btn-ngo-primary" disabled={saving}>
                  {saving ? 'Saving…' : editingStory ? 'Save Story Changes' : '+ Add Story'}
                </button>
                {editingStory && (
                  <button type="button" className="btn btn-outline-secondary" onClick={resetStoryForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
            <div className="mt-4 border-top pt-2">
              {stories.map((item) => {
                const isSelected = editingStory && String(editingStory.id) === String(item.id);
                return (
                  <div
                    className={`d-flex align-items-start justify-content-between gap-3 py-3 border-bottom ${isSelected ? 'bg-light px-2 rounded' : ''}`}
                    key={item.id || item.title}
                  >
                    <img
                      src={sanitizeImageUrl(item.imageUrl, '/images/thisaigal/thisaigal_community_outreach1.jpeg')}
                      alt={item.title}
                      style={{ width: 72, height: 54, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                    />
                    <div className="flex-grow-1">
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <strong className="text-ngo-primary">{item.title}</strong>
                        <span className={`badge ${item.published === false ? 'bg-secondary' : 'bg-success'}`}>
                          {item.published === false ? 'Hidden' : 'Live'}
                        </span>
                      </div>
                      {item.location && <div className="small text-ngo-secondary mb-1">{item.location}</div>}
                      <p className="small text-muted mb-0">{item.summary}</p>
                    </div>
                    <div className="d-flex flex-column flex-sm-row gap-2 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => {
                          setError('');
                          setMessage('');
                          setEditingStory(item);
                          setAchievement({
                            title: item.title || '',
                            summary: item.summary || '',
                            location: item.location || '',
                            imageUrl: item.imageUrl || '/images/thisaigal/thisaigal_community_outreach1.jpeg',
                            published: item.published !== false
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        disabled={saving}
                        onClick={() => removeAchievement(item)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
              {stories.length === 0 && (
                <div className="text-muted small py-3 text-center">No success stories yet. Add one above.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const EMPTY_PROGRAMME = {
  id: null,
  slug: '',
  title: '',
  shortDescription: '',
  overview: '',
  problemsAddressed: '',
  objectives: '',
  activitiesServices: '',
  targetBeneficiaries: '',
  implementationApproach: '',
  heroImageUrl: '/images/community/community-food-support.jpg',
  published: true
};

export function AdminProgrammes() {
  const { programmes, setProgrammes } = useAuth();
  const [form, setForm] = useState({ ...EMPTY_PROGRAMME });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.shortDescription.trim()) return;
    setError('');
    setMessage('');
    setSaving(true);
    const isNew = !form.id;
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        slug: form.slug?.trim() || `${makeSlug(form.title)}${isNew ? `-${Date.now()}` : ''}`,
        shortDescription: form.shortDescription.trim(),
        overview: form.overview?.trim() || '',
        problemsAddressed: form.problemsAddressed?.trim() || '',
        objectives: form.objectives?.trim() || '',
        activitiesServices: form.activitiesServices?.trim() || '',
        targetBeneficiaries: form.targetBeneficiaries?.trim() || '',
        implementationApproach: form.implementationApproach?.trim() || '',
        heroImageUrl: sanitizeImageUrl(form.heroImageUrl, '/images/community/community-food-support.jpg'),
        published: form.published !== false
      };
      const saved = isNew
        ? await supabaseDataService.createProgramme(payload)
        : await supabaseDataService.updateProgramme(payload);
      setProgrammes((prev) => (isNew ? [saved, ...prev] : prev.map((p) => (String(p.id) === String(saved.id) ? saved : p))));
      setForm({ ...EMPTY_PROGRAMME });
      setMessage(isNew ? 'Programme added.' : 'Programme updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save this programme.');
    } finally {
      setSaving(false);
    }
  };

  const removeProgramme = async (item) => {
    setError('');
    setMessage('');
    try {
      await supabaseDataService.deleteProgramme(item.id);
      setProgrammes((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
      if (form.id && String(form.id) === String(item.id)) setForm({ ...EMPTY_PROGRAMME });
      setMessage('Programme deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this programme.');
    }
  };

  return (
    <div>
      <SectionHeader
        eyebrow="Website & Media · Homepage & /programmes"
        title="Programme Management"
        description="Add, edit, update cover images, or delete humanitarian programme cards shown on the public website."
      />
      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form className="card ngo-card p-4 mb-4" onSubmit={handleSubmit}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold text-ngo-primary mb-0">{form.id ? `Edit Programme: ${form.title}` : 'Add New Programme'}</h5>
          {form.id && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setForm({ ...EMPTY_PROGRAMME })}>Cancel Edit</button>}
        </div>
        <div className="row g-3">
          <div className="col-md-7">
            <label className="form-label small fw-semibold w-100">
              Programme Title *
              <input className="form-control mt-1" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className="form-label small fw-semibold w-100">
              Short Description *
              <textarea className="form-control mt-1" rows="2" required value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
            </label>
            <div className="row g-2">
              <div className="col-md-6">
                <label className="form-label small fw-semibold w-100">
                  Target Beneficiaries
                  <input className="form-control mt-1" value={form.targetBeneficiaries} onChange={(e) => setForm({ ...form, targetBeneficiaries: e.target.value })} />
                </label>
              </div>
              <div className="col-md-6 d-flex align-items-end">
                <div className="form-check mb-2">
                  <input id="progPublished" type="checkbox" className="form-check-input" checked={form.published !== false} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
                  <label htmlFor="progPublished" className="form-check-label small fw-semibold">Published on website</label>
                </div>
              </div>
            </div>
            <label className="form-label small fw-semibold w-100 mt-1">
              Overview <span className="text-muted fw-normal">(press Enter for new paragraphs)</span>
              <textarea className="form-control mt-1" rows="3" value={form.overview || ''} onChange={(e) => setForm({ ...form, overview: e.target.value })} />
            </label>
            <div className="row g-2 mt-1">
              <div className="col-md-6">
                <label className="form-label small fw-semibold w-100">
                  Problems Addressed
                  <textarea className="form-control mt-1" rows="3" value={form.problemsAddressed || ''} onChange={(e) => setForm({ ...form, problemsAddressed: e.target.value })} placeholder="Key problems this programme solves..." />
                </label>
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold w-100">
                  Objectives
                  <textarea className="form-control mt-1" rows="3" value={form.objectives || ''} onChange={(e) => setForm({ ...form, objectives: e.target.value })} placeholder="Primary goals and outcomes..." />
                </label>
              </div>
            </div>
            <div className="row g-2 mt-1">
              <div className="col-md-6">
                <label className="form-label small fw-semibold w-100">
                  Activities &amp; Services
                  <textarea className="form-control mt-1" rows="3" value={form.activitiesServices || ''} onChange={(e) => setForm({ ...form, activitiesServices: e.target.value })} placeholder="Workshops, drives, services delivered..." />
                </label>
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold w-100">
                  Implementation Approach
                  <textarea className="form-control mt-1" rows="3" value={form.implementationApproach || ''} onChange={(e) => setForm({ ...form, implementationApproach: e.target.value })} placeholder="How the team delivers and verifies impact..." />
                </label>
              </div>
            </div>
            <label className="form-label small fw-semibold w-100 mt-1">
              URL Slug (optional)
              <input className="form-control mt-1" placeholder="auto-generated from title" value={form.slug || ''} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </label>
          </div>
          <div className="col-md-5">
            <ImageInput label="Programme Image" value={form.heroImageUrl} onChange={(url) => setForm({ ...form, heroImageUrl: url })} onError={setError} previewHeight={150} />
            <button className="btn btn-ngo-primary w-100 mt-2" disabled={saving}>{form.id ? 'Save Programme Changes' : '+ Add Programme'}</button>
          </div>
        </div>
      </form>
      <DataTable
        columns={[
          {
            key: 'heroImageUrl',
            header: 'Image',
            render: (r) => <img src={sanitizeImageUrl(r.heroImageUrl, '/images/community/community-food-support.jpg')} alt={r.title} style={{ width: 64, height: 42, objectFit: 'cover', borderRadius: 6 }} />
          },
          { key: 'title', header: 'Programme' },
          { key: 'shortDescription', header: 'Summary' },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setForm({ ...EMPTY_PROGRAMME, ...r })}>Edit</button>
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => removeProgramme(r)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={programmes}
      />
    </div>
  );
}

const EMPTY_INSTITUTION = {
  id: null,
  code: '',
  name: '',
  tagline: '',
  location: 'Villuppuram, Tamil Nadu',
  contactEmail: '',
  contactPhone: '',
  introduction: '',
  missionObjectives: '',
  services: '',
  activities: '',
  heroImageUrl: '/images/thisaigal/thisaigal_tanuvas_seminar.jpeg'
};

export function AdminInstitutions() {
  const { institutions, setInstitutions } = useAuth();
  const [form, setForm] = useState({ ...EMPTY_INSTITUTION });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const toText = (val) => (Array.isArray(val) ? val.join(', ') : (val || ''));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) return;
    setError('');
    setMessage('');
    setSaving(true);
    const isNew = !form.id;
    try {
      const normalizedCode = form.code.trim().toUpperCase();
      const imageUrl = sanitizeImageUrl(form.heroImageUrl || form.image, '/images/nature/forest-background.jpg');
      const payload = {
        ...form,
        code: normalizedCode,
        slug: form.slug || makeSlug(normalizedCode),
        name: form.name.trim(),
        tagline: form.tagline?.trim() || 'Specialised NGO Institution',
        location: form.location?.trim() || 'Villuppuram, Tamil Nadu',
        contactEmail: form.contactEmail?.trim() || '',
        contactPhone: form.contactPhone?.trim() || '',
        introduction: form.introduction?.trim() || '',
        missionObjectives: form.missionObjectives?.trim() || '',
        services: form.services,
        activities: form.activities,
        heroImageUrl: imageUrl,
        image: imageUrl
      };
      const saved = isNew
        ? await supabaseDataService.createInstitution(payload)
        : await supabaseDataService.updateInstitution(payload);
      setInstitutions((prev) => (isNew ? [saved, ...prev] : prev.map((inst) => (String(inst.id) === String(saved.id) ? saved : inst))));
      setForm({ ...EMPTY_INSTITUTION });
      setMessage(isNew ? 'Institution added to public website.' : 'Institution updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save this institution.');
    } finally {
      setSaving(false);
    }
  };

  const removeInstitution = async (item) => {
    setError('');
    setMessage('');
    try {
      await supabaseDataService.deleteInstitution(item.id);
      setInstitutions((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
      if (form.id && String(form.id) === String(item.id)) setForm({ ...EMPTY_INSTITUTION });
      setMessage('Institution deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this institution.');
    }
  };

  return (
    <div>
      <SectionHeader
        eyebrow="Website & Media · Homepage & /institutions"
        title="Institution Management"
        description="Add, edit, change photos, or delete the specialised institutions displayed on the Homepage and Institutions page."
      />
      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form className="card ngo-card p-4 mb-4" onSubmit={handleSubmit}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold text-ngo-primary mb-0">{form.id ? `Edit Institution: ${form.code}` : 'Add New Institution'}</h5>
          {form.id && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setForm({ ...EMPTY_INSTITUTION })}>Cancel Edit</button>}
        </div>
        <div className="row g-3">
          <div className="col-md-7">
            <div className="row g-2">
              <div className="col-sm-4">
                <label className="form-label small fw-semibold w-100">
                  Code *
                  <input className="form-control mt-1" placeholder="e.g. CEDIS" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
                </label>
              </div>
              <div className="col-sm-8">
                <label className="form-label small fw-semibold w-100">
                  Institution Name *
                  <input className="form-control mt-1" placeholder="Full Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </label>
              </div>
              <div className="col-sm-6">
                <label className="form-label small fw-semibold w-100">
                  Location
                  <input className="form-control mt-1" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </label>
              </div>
              <div className="col-sm-6">
                <label className="form-label small fw-semibold w-100">
                  Contact Email
                  <input type="email" className="form-control mt-1" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
                </label>
              </div>
            </div>
            <label className="form-label small fw-semibold w-100 mt-1">
              Tagline
              <input className="form-control mt-1" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </label>
            <label className="form-label small fw-semibold w-100 mt-1">
              Introduction <span className="text-muted fw-normal">(press Enter for new paragraphs)</span>
              <textarea className="form-control mt-1" rows="2" value={form.introduction || ''} onChange={(e) => setForm({ ...form, introduction: e.target.value })} />
            </label>
            <label className="form-label small fw-semibold w-100 mt-1">
              Mission &amp; Objectives
              <textarea className="form-control mt-1" rows="2" value={form.missionObjectives || ''} onChange={(e) => setForm({ ...form, missionObjectives: e.target.value })} />
            </label>
            <div className="row g-2 mt-1">
              <div className="col-sm-6">
                <label className="form-label small fw-semibold w-100">
                  URL Slug (e.g. cedis)
                  <input className="form-control mt-1" placeholder="auto from code" value={form.slug || ''} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
                </label>
              </div>
              <div className="col-sm-6">
                <label className="form-label small fw-semibold w-100">
                  Contact Phone
                  <input className="form-control mt-1" value={form.contactPhone || ''} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
                </label>
              </div>
            </div>
            <div className="row g-2 mt-1">
              <div className="col-sm-6">
                <label className="form-label small fw-semibold w-100">
                  Services (comma-separated)
                  <input className="form-control mt-1" value={toText(form.services)} onChange={(e) => setForm({ ...form, services: e.target.value })} />
                </label>
              </div>
              <div className="col-sm-6">
                <label className="form-label small fw-semibold w-100">
                  Key Activities (comma-separated)
                  <input className="form-control mt-1" value={toText(form.activities)} onChange={(e) => setForm({ ...form, activities: e.target.value })} />
                </label>
              </div>
            </div>
          </div>
          <div className="col-md-5">
            <ImageInput
              label="Institution Card Image"
              value={form.heroImageUrl || form.image || ''}
              onChange={(url) => setForm({ ...form, heroImageUrl: url, image: url })}
              onError={setError}
              previewHeight={165}
            />
            <button className="btn btn-ngo-primary w-100 mt-2" disabled={saving}>
              {form.id ? 'Save Institution Changes' : '+ Add Institution'}
            </button>
          </div>
        </div>
      </form>
      <DataTable
        columns={[
          {
            key: 'heroImageUrl',
            header: 'Image',
            render: (r) => <img src={sanitizeImageUrl(r.heroImageUrl || r.image, '/images/nature/forest-background.jpg')} alt={r.name} style={{ width: 64, height: 42, objectFit: 'cover', borderRadius: 6 }} />
          },
          { key: 'code', header: 'Code' },
          { key: 'name', header: 'Institution Name' },
          { key: 'location', header: 'Location' },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setForm({
                    ...EMPTY_INSTITUTION,
                    ...r,
                    heroImageUrl: r.heroImageUrl || r.image || '/images/nature/forest-background.jpg',
                    services: toText(r.services),
                    activities: toText(r.activities)
                  })}
                >
                  Edit
                </button>
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => removeInstitution(r)}>Delete</button>
              </div>
            )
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
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const cleanTitle = title.trim();
      const saved = await supabaseDataService.createCampaign({
        slug: `${makeSlug(cleanTitle)}-${Date.now()}`,
        title: cleanTitle,
        programme: programme.trim(),
        summary: summary.trim() || cleanTitle,
        goalAmount: Number(goalAmount || 100000),
        raisedAmount: 0,
        status: 'ACTIVE',
        featured: false,
        imageUrl: sanitizeImageUrl(imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')
      });
      setCampaigns((prev) => [saved, ...prev]);
      setTitle('');
      setSummary('');
      setGoalAmount('');
      setMessage('Campaign created.');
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
    setMessage('');
    setSaving(true);
    try {
      const updated = await supabaseDataService.updateCampaign({
        ...editing,
        title: editing.title.trim(),
        summary: editing.summary?.trim() || editing.title.trim(),
        goalAmount: Number(editing.goalAmount || 0),
        raisedAmount: Math.max(0, Number(editing.raisedAmount ?? 0)),
        imageUrl: sanitizeImageUrl(editing.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')
      });
      setCampaigns((prev) => prev.map((item) => (String(item.id) === String(updated.id) ? updated : item)));
      setEditing(null);
      setMessage('Campaign updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not update this campaign.');
    } finally {
      setSaving(false);
    }
  };

  const resetAllCampaignsRaised = async () => {
    if (!window.confirm('Reset Raised Amount to ₹0 across ALL fundraising campaigns?')) return;
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const updatedList = await supabaseDataService.resetAllCampaignsToZero();
      if (updatedList.length > 0) {
        setCampaigns(updatedList);
      } else {
        setCampaigns((prev) => prev.map((c) => ({ ...c, raisedAmount: 0, status: 'ACTIVE' })));
      }
      setMessage('All campaigns reset to ₹0 raised and active status.');
    } catch (resetError) {
      setError(resetError.message || 'Could not reset campaign totals.');
    } finally {
      setSaving(false);
    }
  };

  const removeCampaign = async (item) => {
    setError('');
    setMessage('');
    try {
      await supabaseDataService.deleteCampaign(item.id);
      setCampaigns((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
      setMessage('Campaign deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this campaign.');
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
        <SectionHeader
          eyebrow="Website & Media · Homepage & /campaigns"
          title="Campaign Management"
          description="Add fundraising campaigns, edit targets and raised amounts, feature one on the Homepage, or delete old campaigns."
        />
        <button
          type="button"
          className="btn btn-outline-warning btn-sm mb-3"
          disabled={saving}
          onClick={resetAllCampaignsRaised}
        >
          Reset All Campaigns to ₹0
        </button>
      </div>
      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form className="card ngo-card p-4 mb-4" onSubmit={handleAdd}>
        <h5 className="fw-bold text-ngo-primary mb-3">Add New Campaign</h5>
        <div className="row g-3">
          <div className="col-md-7">
            <div className="row g-2">
              <div className="col-md-7"><input className="form-control" placeholder="Campaign Title *" required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
              <div className="col-md-5"><input type="number" className="form-control" placeholder="Goal Amount (₹) *" required value={goalAmount} onChange={(e) => setGoalAmount(e.target.value)} /></div>
              <div className="col-12"><input className="form-control" placeholder="Programme Name" value={programme} onChange={(e) => setProgramme(e.target.value)} /></div>
              <div className="col-12"><textarea rows="2" className="form-control" placeholder="Campaign description / summary" value={summary} onChange={(e) => setSummary(e.target.value)} /></div>
            </div>
          </div>
          <div className="col-md-5">
            <ImageInput label="Campaign Image" value={imageUrl} onChange={setImageUrl} onError={setError} previewHeight={105} />
            <button className="btn btn-ngo-primary w-100 mt-1" disabled={saving}>+ Add Campaign</button>
          </div>
        </div>
      </form>

      {editing && (
        <form className="card ngo-card p-4 mb-4 border-primary" onSubmit={handleUpdate}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-ngo-primary mb-0">Edit Campaign</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setEditing(null)} />
          </div>
          <div className="row g-3">
            <div className="col-md-7">
              <div className="row g-2">
                <div className="col-md-8">
                  <label className="form-label small fw-semibold w-100">Title *<input className="form-control mt-1" required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></label>
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold w-100">Status
                    <select className="form-select mt-1" value={editing.status || 'ACTIVE'} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </label>
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold w-100">Programme<input className="form-control mt-1" value={editing.programme || ''} onChange={(e) => setEditing({ ...editing, programme: e.target.value })} /></label>
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold w-100">Goal (₹)<input type="number" min="0" className="form-control mt-1" value={editing.goalAmount ?? 0} onChange={(e) => setEditing({ ...editing, goalAmount: e.target.value })} /></label>
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold w-100">Raised (₹)<input type="number" min="0" className="form-control mt-1" value={editing.raisedAmount ?? 0} onChange={(e) => setEditing({ ...editing, raisedAmount: e.target.value })} /></label>
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold w-100">Summary<textarea className="form-control mt-1" rows="2" value={editing.summary || ''} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} /></label>
                </div>
              </div>
            </div>
            <div className="col-md-5">
              <ImageInput label="Campaign Image" value={editing.imageUrl || ''} onChange={(url) => setEditing({ ...editing, imageUrl: url })} onError={setError} previewHeight={120} />
              <div className="form-check mb-2">
                <input id="campaignFeaturedCheck" type="checkbox" className="form-check-input" checked={Boolean(editing.featured)} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} />
                <label htmlFor="campaignFeaturedCheck" className="form-check-label small fw-semibold">Featured on Homepage</label>
              </div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={saving}>Save campaign</button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </form>
      )}

      <DataTable
        columns={[
          {
            key: 'imageUrl',
            header: 'Image',
            render: (r) => <img src={sanitizeImageUrl(r.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')} alt={r.title} style={{ width: 64, height: 42, objectFit: 'cover', borderRadius: 6 }} />
          },
          { key: 'title', header: 'Campaign' },
          { key: 'status', header: 'Status' },
          { key: 'raisedAmount', header: 'Raised (₹)', render: (c) => `₹${Number(c.raisedAmount || 0).toLocaleString('en-IN')}` },
          { key: 'goalAmount', header: 'Goal (₹)', render: (c) => `₹${Number(c.goalAmount).toLocaleString('en-IN')}` },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setEditing({ ...r })}>Edit</button>
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => removeCampaign(r)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={campaigns}
      />
    </div>
  );
}

const EMPTY_URGENT_CARD = {
  id: '',
  eyebrow: 'Urgent need',
  title: '',
  summary: '',
  goalAmount: 100000,
  raisedAmount: 0,
  imageUrl: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
  link: '/donate',
  active: true
};

export function AdminUrgentDonations() {
  const { urgentDonations, setUrgentDonations, recordAudit } = useAuth();
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const cards = urgentDonations || [];

  const persistCards = async (nextCards, successMsg) => {
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('urgent_donations', nextCards);
      setUrgentDonations(Array.isArray(saved) ? saved : nextCards);
      setMessage(successMsg);
      return true;
    } catch (err) {
      setError(err.message || 'Could not save Urgent Donation cards.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!draft?.title?.trim() || !draft?.summary?.trim()) {
      setError('Card title and summary are required.');
      return;
    }
    const isNew = !draft.id;
    const normalized = {
      ...EMPTY_URGENT_CARD,
      ...draft,
      id: isNew ? `urgent-${Date.now()}` : draft.id,
      eyebrow: draft.eyebrow?.trim() || 'Urgent need',
      title: draft.title.trim(),
      summary: draft.summary.trim(),
      goalAmount: Math.max(0, Number(draft.goalAmount || 0)),
      raisedAmount: Math.max(0, Number(draft.raisedAmount || 0)),
      imageUrl: sanitizeImageUrl(draft.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg'),
      link: sanitizeNavigationLink(draft.link, '/donate'),
      active: draft.active !== false
    };
    const next = isNew
      ? [normalized, ...cards]
      : cards.map((item) => (item.id === normalized.id ? normalized : item));
    if (await persistCards(next, isNew ? 'Added Urgent Donation card to Homepage.' : 'Updated Urgent Donation card.')) {
      recordAudit?.('URGENT_CARD_SAVED', 'UrgentDonations', `${isNew ? 'Added' : 'Updated'} urgent card "${normalized.title}".`);
      setDraft(null);
    }
  };

  const moveCard = async (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= cards.length) return;
    const next = [...cards];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    await persistCards(next, 'Card display order updated.');
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-4">
        <SectionHeader
          eyebrow="Urgent Aid · Homepage Cards"
          title="Urgent Donation Requirements Cards"
          description="Add, edit, change photos, reorder, or delete the Urgent Donation Requirement cards displayed on the public Homepage."
        />
        <div className="d-flex flex-wrap gap-2 mb-4">
          <button type="button" className="btn btn-ngo-primary" onClick={() => setDraft({ ...EMPTY_URGENT_CARD })}>+ Add Urgent Card</button>
          <button
            type="button"
            className="btn btn-outline-warning"
            disabled={saving}
            onClick={() => persistCards(cards.map((c) => ({ ...c, raisedAmount: 0 })), 'All Urgent Donation card totals reset to ₹0.')}
          >
            Reset Raised to ₹0
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={saving}
            onClick={() => persistCards(URGENT_DONATION_REQUIREMENTS, 'Default Urgent Donation cards restored.')}
          >
            Reset defaults
          </button>
        </div>
      </div>

      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="row g-3">
            {cards.map((card, idx) => (
              <div className="col-md-6" key={card.id}>
                <div className={`card ngo-card overflow-hidden h-100 ${card.active === false ? 'opacity-75' : ''}`}>
                  <img src={sanitizeImageUrl(card.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')} alt={card.title} className="admin-photo-preview" />
                  <div className="p-3 d-flex flex-column flex-grow-1">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="section-eyebrow">{card.eyebrow || 'Urgent need'}</span>
                      <span className={`badge ${card.active === false ? 'bg-secondary' : 'bg-success'}`}>{card.active === false ? 'Hidden' : 'Visible'}</span>
                    </div>
                    <h5 className="fw-bold text-ngo-primary mb-1">{card.title}</h5>
                    <p className="small text-muted flex-grow-1 mb-2">{card.summary}</p>
                    <div className="small mb-2">
                      Raised <strong>₹{Number(card.raisedAmount || 0).toLocaleString('en-IN')}</strong> / Goal <strong>₹{Number(card.goalAmount || 0).toLocaleString('en-IN')}</strong>
                    </div>
                    <div className="d-flex flex-wrap gap-1 mt-auto">
                      <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setDraft({ ...card })}>Edit</button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        disabled={saving}
                        onClick={() => persistCards(cards.map((c) => (c.id === card.id ? { ...c, active: c.active === false } : c)), 'Card visibility updated.')}
                      >
                        {card.active === false ? 'Show' : 'Hide'}
                      </button>
                      <button type="button" className="btn btn-outline-secondary btn-sm" disabled={idx === 0 || saving} onClick={() => moveCard(idx, -1)}>↑</button>
                      <button type="button" className="btn btn-outline-secondary btn-sm" disabled={idx === cards.length - 1 || saving} onClick={() => moveCard(idx, 1)}>↓</button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        disabled={saving}
                        onClick={() => persistCards(cards.filter((c) => c.id !== card.id), 'Urgent card deleted.')}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {cards.length === 0 && (
              <div className="col-12">
                <div className="card ngo-card p-4 text-muted">No Urgent Donation cards configured. Click &ldquo;+ Add Urgent Card&rdquo;.</div>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          {draft ? (
            <form className="card ngo-card p-4 sticky-top" style={{ top: 20 }} onSubmit={handleSave}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold text-ngo-primary mb-0">{draft.id ? 'Edit Urgent Donation Card' : 'Add Urgent Donation Card'}</h5>
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setDraft(null)} />
              </div>
              <label className="form-label small fw-semibold w-100 mb-2">
                Badge Label
                <input className="form-control mt-1" value={draft.eyebrow || ''} onChange={(e) => setDraft({ ...draft, eyebrow: e.target.value })} placeholder="Urgent relief" />
              </label>
              <label className="form-label small fw-semibold w-100 mb-2">
                Title *
                <input className="form-control mt-1" required value={draft.title || ''} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </label>
              <label className="form-label small fw-semibold w-100 mb-2">
                Summary *
                <textarea className="form-control mt-1" rows="3" required value={draft.summary || ''} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
              </label>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold w-100">Goal (₹)<input type="number" min="0" className="form-control mt-1" value={draft.goalAmount ?? 0} onChange={(e) => setDraft({ ...draft, goalAmount: e.target.value })} /></label>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold w-100">Raised (₹)<input type="number" min="0" className="form-control mt-1" value={draft.raisedAmount ?? 0} onChange={(e) => setDraft({ ...draft, raisedAmount: e.target.value })} /></label>
                </div>
              </div>
              <label className="form-label small fw-semibold w-100 mb-2">
                Donate / Target Link
                <input className="form-control mt-1" value={draft.link || '/donate'} onChange={(e) => setDraft({ ...draft, link: e.target.value })} />
              </label>
              <ImageInput label="Card Image" value={draft.imageUrl} onChange={(url) => setDraft({ ...draft, imageUrl: url })} onError={setError} />
              <div className="form-check my-2">
                <input id="urgentActiveToggle" type="checkbox" className="form-check-input" checked={draft.active !== false} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
                <label htmlFor="urgentActiveToggle" className="form-check-label small fw-semibold">Show on public Homepage</label>
              </div>
              <div className="d-flex gap-2 mt-2">
                <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={saving}>{draft.id ? 'Save Card Changes' : 'Add Card'}</button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setDraft(null)}>Cancel</button>
              </div>
            </form>
          ) : (
            <div className="card ngo-card p-4 text-muted">
              Select <strong>Edit</strong> on any Urgent Donation card to modify its details or image, or click <strong>+ Add Urgent Card</strong>.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const EMPTY_DONATION_EDIT = {
  id: null,
  donorUniqueId: '',
  donorName: '',
  donorEmail: '',
  donorPhone: '',
  amount: '',
  frequency: 'ONE_TIME',
  purpose: 'General Humanitarian Support',
  campaignId: '',
  programmeId: '',
  status: 'SUCCESS',
  anonymousPublic: false,
  gatewayOrderId: '',
  gatewayPaymentId: ''
};

export function AdminDonations() {
  const { donations, setDonations, campaigns, programmes, recordAudit, lookupPaymentsByUniqueId } = useAuth();
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [editingDonation, setEditingDonation] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminService.listDonations()
      .then((rows) => {
        if (active && Array.isArray(rows)) {
          setDonations(rows);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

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

  const handleSaveDonation = async (e) => {
    e.preventDefault();
    if (!editingDonation) return;
    setError('');
    setMessage('');
    setSaving(true);
    const isNew = !editingDonation.id;
    try {
      const payload = {
        ...editingDonation,
        amount: Number(editingDonation.amount || 0),
        campaignId: editingDonation.campaignId ? Number(editingDonation.campaignId) : null,
        programmeId: editingDonation.programmeId ? Number(editingDonation.programmeId) : null
      };
      const saved = isNew
        ? await adminService.createDonation(payload)
        : await adminService.updateDonation(editingDonation.id, payload);
      setDonations((prev) => (isNew
        ? [saved, ...prev]
        : prev.map((item) => (String(item.id) === String(saved.id) ? saved : item))));
      setMessage(isNew ? `Donation record #${saved.id} added.` : `Donation record #${saved.id} updated.`);
      recordAudit?.(isNew ? 'DONATION_ADDED' : 'DONATION_UPDATED', 'Donation', `${isNew ? 'Created' : 'Updated'} donation #${saved.id} (${saved.donorName}).`);
      setEditingDonation(null);
    } catch (saveErr) {
      setError(saveErr.response?.data?.message || saveErr.message || 'Could not save donation record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDonation = async (item) => {
    if (!window.confirm(`Delete donation #${item.id} (${item.donorName} · ₹${Number(item.amount || 0).toLocaleString('en-IN')})?`)) return;
    setError('');
    setMessage('');
    setSaving(true);
    try {
      await adminService.deleteDonation(item.id);
      setDonations((prev) => prev.filter((d) => String(d.id) !== String(item.id)));
      if (editingDonation && String(editingDonation.id) === String(item.id)) setEditingDonation(null);
      setMessage(`Donation #${item.id} deleted.`);
      recordAudit?.('DONATION_DELETED', 'Donation', `Deleted donation #${item.id} (${item.donorName}).`);
    } catch (delErr) {
      setError(delErr.response?.data?.message || delErr.message || 'Could not delete donation record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
        <SectionHeader
          eyebrow="Donations & Finance"
          title="Donation Management, Excel Export & Unique ID Lookup"
          description="Download full payment details (.xlsx), search donor totals by Unique ID, or add, edit, and delete donation records."
        />
        <div className="d-flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            className="btn btn-ngo-primary"
            onClick={() => downloadPaymentsExcelWorkbook(donations)}
          >
            Download Payment Details Excel (.xlsx)
          </button>
          <button
            type="button"
            className="btn btn-ngo-teal"
            onClick={() => setEditingDonation({ ...EMPTY_DONATION_EDIT })}
          >
            + Add Donation Record
          </button>
        </div>
      </div>

      {message && <div className="alert alert-success py-2 small">{message}</div>}
      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      {editingDonation && (
        <form className="card ngo-card p-4 mb-4 border-primary" onSubmit={handleSaveDonation}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-ngo-primary mb-0">
              {editingDonation.id ? `Edit Donation #${editingDonation.id}` : 'Add Manual / Verified Donation Record'}
            </h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setEditingDonation(null)} />
          </div>
          <div className="row g-2">
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Donor Full Name *<input className="form-control mt-1" required value={editingDonation.donorName} onChange={(e) => setEditingDonation({ ...editingDonation, donorName: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Donor Email *<input type="email" className="form-control mt-1" required value={editingDonation.donorEmail} onChange={(e) => setEditingDonation({ ...editingDonation, donorEmail: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Donor Phone *<input className="form-control mt-1" required value={editingDonation.donorPhone} onChange={(e) => setEditingDonation({ ...editingDonation, donorPhone: e.target.value })} /></label></div>
            <div className="col-md-3"><label className="form-label small fw-semibold w-100">Unique Donor ID<input className="form-control mt-1" value={editingDonation.donorUniqueId || ''} onChange={(e) => setEditingDonation({ ...editingDonation, donorUniqueId: e.target.value })} placeholder="Auto-generated if empty" /></label></div>
            <div className="col-md-3"><label className="form-label small fw-semibold w-100">Amount (₹) *<input type="number" min="1" step="0.01" className="form-control mt-1" required value={editingDonation.amount} onChange={(e) => setEditingDonation({ ...editingDonation, amount: e.target.value })} /></label></div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold w-100">Status
                <select className="form-select mt-1" value={editingDonation.status || 'PENDING'} onChange={(e) => setEditingDonation({ ...editingDonation, status: e.target.value })}>
                  {['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'].map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </label>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold w-100">Campaign (Where)
                <select className="form-select mt-1" value={editingDonation.campaignId || ''} onChange={(e) => setEditingDonation({ ...editingDonation, campaignId: e.target.value })}>
                  <option value="">General Fund</option>
                  {(campaigns || []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </label>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold w-100">Programme (Where)
                <select className="form-select mt-1" value={editingDonation.programmeId || ''} onChange={(e) => setEditingDonation({ ...editingDonation, programmeId: e.target.value })}>
                  <option value="">General</option>
                  {(programmes || []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </label>
            </div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Purpose / Cause<input className="form-control mt-1" value={editingDonation.purpose || ''} onChange={(e) => setEditingDonation({ ...editingDonation, purpose: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Gateway Payment ID<input className="form-control mt-1" value={editingDonation.gatewayPaymentId || ''} onChange={(e) => setEditingDonation({ ...editingDonation, gatewayPaymentId: e.target.value })} placeholder="pay_..." /></label></div>
            <div className="col-12 d-flex justify-content-between align-items-center flex-wrap gap-2 mt-2">
              <div className="form-check">
                <input id="adminDonAnon" type="checkbox" className="form-check-input" checked={Boolean(editingDonation.anonymousPublic)} onChange={(e) => setEditingDonation({ ...editingDonation, anonymousPublic: e.target.checked })} />
                <label htmlFor="adminDonAnon" className="form-check-label small fw-semibold">Anonymous public display</label>
              </div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-ngo-primary btn-sm" disabled={saving}>{saving ? 'Saving…' : editingDonation.id ? 'Save Changes' : 'Add Donation'}</button>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditingDonation(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </form>
      )}

      <div className="card ngo-card p-4 mb-4">
        <span className="admin-eyebrow mb-1">Donor Payment Investigation</span>
        <h5 className="fw-bold text-ngo-primary mb-2">Check Who Paid &amp; How Much by Unique ID</h5>
        <form className="row g-2 align-items-center" onSubmit={handleLookup}>
          <div className="col-md-8">
            <input
              className="form-control"
              placeholder="Enter Unique ID (TC-DNR-..., TC-GST-...), Order ID, or Email"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
            />
          </div>
          <div className="col-md-2"><button type="submit" className="btn btn-ngo-primary w-100">Check ID</button></div>
          <div className="col-md-2"><button type="button" className="btn btn-outline-secondary w-100" onClick={() => { setLookupQuery(''); setLookupResult(null); setLookupError(''); }}>Clear</button></div>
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
                  <div className="mt-2">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => downloadPaymentsExcelWorkbook(lookupResult.donations || [])}
                    >
                      Download Lookup Excel (.xlsx)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <DataTable
        columns={[
          { key: 'donorUniqueId', header: 'Unique ID', render: (d) => <code>{d.donorUniqueId || '—'}</code> },
          { key: 'id', header: 'Ref ID' },
          { key: 'donorName', header: 'Who Paid', render: (d) => <div><div className="fw-semibold">{d.donorName}{d.anonymousPublic ? ' (Anon)' : ''}</div><div className="small text-muted">{d.donorEmail} · {d.donorPhone || '—'}</div></div> },
          { key: 'purpose', header: 'Where / Cause', render: (d) => <span className="small">{[d.campaign, d.programme, d.purpose].filter(Boolean).join(' · ') || 'General'}</span> },
          { key: 'amount', header: 'Amount', render: (d) => `₹${Number(d.amount).toLocaleString('en-IN')}` },
          { key: 'status', header: 'Status', render: (d) => <StatusBadge status={d.status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (d) => (
              <div className="d-flex gap-1">
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setEditingDonation({ ...EMPTY_DONATION_EDIT, ...d })}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  disabled={saving}
                  onClick={() => handleDeleteDonation(d)}
                >
                  Delete
                </button>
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
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const updateStatus = async (item, status) => {
    setError('');
    setMessage('');
    setSavingId(item.id);
    try {
      const saved = await supabaseDataService.updateVolunteerStatus(item.id, status);
      setVolunteers((items) => items.map((entry) => (String(entry.id) === String(saved.id) ? saved : entry)));
    } catch (saveError) {
      setError(saveError.message || 'Could not update this volunteer application.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveVolunteer = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setMessage('');
    setSavingId(editing.id);
    try {
      const saved = await supabaseDataService.updateVolunteer(editing);
      setVolunteers((items) => items.map((entry) => (String(entry.id) === String(saved.id) ? saved : entry)));
      setEditing(null);
      setMessage('Volunteer details updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not update volunteer details.');
    } finally {
      setSavingId(null);
    }
  };

  const removeVolunteer = async (item) => {
    setError('');
    setMessage('');
    setSavingId(item.id);
    try {
      await supabaseDataService.deleteVolunteer(item.id);
      setVolunteers((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
      if (editing && String(editing.id) === String(item.id)) setEditing(null);
      setMessage('Volunteer deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this volunteer application.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <SectionHeader
        eyebrow="Community & Inbox"
        title="Volunteer Applications"
        description="Review volunteer signups, edit details, approve or reject applications, or delete entries."
      />
      {message && <div className="alert alert-success py-2 small">{message}</div>}
      {error && <div className="alert alert-danger py-2 small">{error}</div>}
      {editing && (
        <form className="card ngo-card p-4 mb-4 border-primary" onSubmit={handleSaveVolunteer}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-ngo-primary mb-0">Edit Volunteer · {editing.fullName}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setEditing(null)} />
          </div>
          <div className="row g-2">
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Full Name *<input className="form-control mt-1" required value={editing.fullName || ''} onChange={(e) => setEditing({ ...editing, fullName: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Email *<input type="email" className="form-control mt-1" required value={editing.email || ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Phone<input className="form-control mt-1" value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></label></div>
            <div className="col-md-3"><label className="form-label small fw-semibold w-100">City<input className="form-control mt-1" value={editing.city || ''} onChange={(e) => setEditing({ ...editing, city: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Interest<input className="form-control mt-1" value={editing.areaOfInterest || ''} onChange={(e) => setEditing({ ...editing, areaOfInterest: e.target.value })} /></label></div>
            <div className="col-md-3"><label className="form-label small fw-semibold w-100">Availability<input className="form-control mt-1" value={editing.availability || ''} onChange={(e) => setEditing({ ...editing, availability: e.target.value })} /></label></div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold w-100">Status
                <select className="form-select mt-1" value={editing.status || 'PENDING'} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  {['PENDING', 'APPROVED', 'REJECTED'].map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </label>
            </div>
          </div>
          <div className="d-flex gap-2 mt-2">
            <button type="submit" className="btn btn-ngo-primary btn-sm" disabled={savingId === editing.id}>Save Changes</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}
      <DataTable
        columns={[
          { key: 'fullName', header: 'Applicant', render: (v) => <div><div className="fw-semibold">{v.fullName}</div><div className="small text-muted">{v.email} · {v.phone || 'No phone'}</div></div> },
          { key: 'city', header: 'City', render: (v) => v.city || '—' },
          { key: 'areaOfInterest', header: 'Interest / Availability', render: (v) => <div><div>{v.areaOfInterest || '—'}</div><div className="small text-muted">{v.availability || ''}</div></div> },
          { key: 'status', header: 'Status', render: (v) => <StatusBadge status={v.status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (v) => (
              <div className="d-flex gap-1 flex-wrap">
                <button className="btn btn-outline-primary btn-sm" onClick={() => setEditing({ ...v })}>Edit</button>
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

const EMPTY_NEWS = {
  id: null,
  title: '',
  category: 'Latest News',
  summary: '',
  content: '',
  imageUrl: '/images/volunteering/volunteers-helping.jpg',
  published: true
};

export function AdminNews() {
  const { news, setNews } = useAuth();
  const [form, setForm] = useState({ ...EMPTY_NEWS });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setError('');
    setMessage('');
    setSaving(true);
    const isNew = !form.id;
    try {
      const cleanTitle = form.title.trim();
      const cleanSummary = form.summary.trim() || cleanTitle;
      const payload = {
        ...form,
        slug: form.slug || `${makeSlug(cleanTitle)}-${Date.now()}`,
        title: cleanTitle,
        category: form.category.trim() || 'Latest News',
        summary: cleanSummary,
        content: form.content.trim() || cleanSummary,
        imageUrl: sanitizeImageUrl(form.imageUrl, '/images/volunteering/volunteers-helping.jpg'),
        published: form.published !== false
      };
      const saved = isNew
        ? await supabaseDataService.createNews(payload)
        : await supabaseDataService.updateNews(payload);
      setNews((prev) => (isNew ? [saved, ...prev] : prev.map((n) => (String(n.id) === String(saved.id) ? saved : n))));
      setForm({ ...EMPTY_NEWS });
      setMessage(isNew ? 'News article published.' : 'News article updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save this news article.');
    } finally {
      setSaving(false);
    }
  };

  const removeNews = async (item) => {
    setError('');
    setMessage('');
    try {
      await supabaseDataService.deleteNews(item.id);
      setNews((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
      if (form.id && String(form.id) === String(item.id)) setForm({ ...EMPTY_NEWS });
      setMessage('News article deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this news article.');
    }
  };

  return (
    <div>
      <SectionHeader
        eyebrow="Website & Media · Homepage & /news"
        title="News & Events Management"
        description="Publish, edit, change photos, or delete news updates, events, and press releases."
      />
      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form className="card ngo-card p-4 mb-4" onSubmit={handleSubmit}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold text-ngo-primary mb-0">{form.id ? 'Edit Article' : 'Publish News Article'}</h5>
          {form.id && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setForm({ ...EMPTY_NEWS })}>Cancel Edit</button>}
        </div>
        <div className="row g-3">
          <div className="col-md-7">
            <div className="row g-2">
              <div className="col-md-8"><input className="form-control" placeholder="Article Headline *" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div className="col-md-4"><input className="form-control" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
              <div className="col-12"><textarea rows="2" className="form-control" placeholder="Short Summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></div>
              <div className="col-12"><textarea rows="3" className="form-control" placeholder="Full Article Content" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
            </div>
          </div>
          <div className="col-md-5">
            <ImageInput label="Article Image" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} onError={setError} previewHeight={120} />
            <div className="form-check my-2">
              <input id="newsPubCheck" type="checkbox" className="form-check-input" checked={form.published !== false} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
              <label htmlFor="newsPubCheck" className="form-check-label small fw-semibold">Published on website</label>
            </div>
            <button className="btn btn-ngo-primary w-100" disabled={saving}>{form.id ? 'Save Article Changes' : '+ Publish Article'}</button>
          </div>
        </div>
      </form>
      <DataTable
        columns={[
          {
            key: 'imageUrl',
            header: 'Image',
            render: (r) => <img src={sanitizeImageUrl(r.imageUrl, '/images/volunteering/volunteers-helping.jpg')} alt={r.title} style={{ width: 64, height: 42, objectFit: 'cover', borderRadius: 6 }} />
          },
          { key: 'title', header: 'Headline' },
          { key: 'category', header: 'Category' },
          { key: 'date', header: 'Date' },
          {
            key: 'actions',
            header: 'Actions',
            render: (n) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setForm({ ...EMPTY_NEWS, ...n })}>Edit</button>
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => removeNews(n)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={news}
      />
    </div>
  );
}

const EMPTY_HELP_REQUEST = {
  id: '',
  displayName: '',
  title: '',
  category: 'Medical Assistance',
  location: 'Villuppuram, Tamil Nadu',
  urgency: 'URGENT',
  status: 'PUBLISHED',
  summary: '',
  story: '',
  whyHelp: '',
  supportType: '',
  requiredAmount: 50000,
  receivedAmount: 0,
  image: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
  consent: true
};

export function AdminHelpRequests() {
  const { requests, setRequests, recordAudit } = useAuth();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [savingId, setSavingId] = useState(null);

  const updateStatus = async (id, status) => {
    setError('');
    setMessage('');
    setSavingId(id);
    try {
      const saved = await supabaseDataService.updateHelpRequestStatus(id, status);
      setRequests((items) => items.map((item) => (String(item.id) === String(id) ? saved : item)));
      recordAudit?.('HELP_REQUEST_STATUS_UPDATED', 'HelpRequest', `Updated public help request ${id} to ${status}.`);
      setMessage('Status updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not update this help request.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    if (!form?.title?.trim()) return;
    setError('');
    setMessage('');
    setSavingId('form');
    const isNew = !form.id;
    try {
      const payload = {
        ...EMPTY_HELP_REQUEST,
        ...form,
        id: isNew ? `hr-${Date.now()}` : form.id,
        displayName: form.displayName?.trim() || form.title.trim(),
        title: form.title.trim(),
        categoryKey: categoryToKey(form.category),
        requiredAmount: Number(form.requiredAmount || 0),
        receivedAmount: Number(form.receivedAmount || 0),
        image: sanitizeImageUrl(form.image, '/images/thisaigal/thisaigal_community_outreach2.jpeg')
      };
      const saved = isNew
        ? await supabaseDataService.createHelpRequest(payload)
        : await supabaseDataService.updateHelpRequest(payload);
      setRequests((items) => (isNew ? [saved, ...items] : items.map((item) => (String(item.id) === String(saved.id) ? saved : item))));
      setForm(null);
      setMessage(isNew ? 'Public Help Request created.' : 'Public Help Request updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save this help request.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setMessage('');
    setSavingId(id);
    try {
      await supabaseDataService.deleteHelpRequest(id);
      setRequests((items) => items.filter((item) => String(item.id) !== String(id)));
      if (form?.id === id) setForm(null);
      setMessage('Help request deleted.');
    } catch (delError) {
      setError(delError.message || 'Could not delete this help request.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
        <SectionHeader
          eyebrow="Urgent Aid · /help-requests"
          title="Public Help Request Cards"
          description="Add, edit, change photos, update status, or delete public Help Request cards shown on /help-requests."
        />
        <button type="button" className="btn btn-ngo-primary mb-4" onClick={() => setForm({ ...EMPTY_HELP_REQUEST })}>
          + Add Help Request Card
        </button>
      </div>
      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      {form && (
        <form className="card ngo-card p-4 mb-4 border-primary" onSubmit={handleSaveForm}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-ngo-primary mb-0">{form.id ? 'Edit Help Request Card' : 'Add Help Request Card'}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setForm(null)} />
          </div>
          <div className="row g-3">
            <div className="col-md-7">
              <div className="row g-2">
                <div className="col-md-6"><label className="form-label small fw-semibold w-100">Display Name *<input className="form-control mt-1" required value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="e.g. Meena's family" /></label></div>
                <div className="col-md-6"><label className="form-label small fw-semibold w-100">Location *<input className="form-control mt-1" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label></div>
                <div className="col-12"><label className="form-label small fw-semibold w-100">Card Title *<input className="form-control mt-1" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label></div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold w-100">Category
                    <select className="form-select mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {['Medical Assistance', 'Children’s Education', 'Food Assistance', 'Emergency Support', 'Poor Families', 'Elderly People'].map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </label>
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold w-100">Urgency
                    <select className="form-select mt-1" value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}>
                      <option value="URGENT">URGENT</option>
                      <option value="HIGH">HIGH</option>
                      <option value="MEDIUM">MEDIUM</option>
                    </select>
                  </label>
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold w-100">Status
                    <select className="form-select mt-1" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      {REQUEST_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                </div>
                <div className="col-md-6"><label className="form-label small fw-semibold w-100">Needed (₹)<input type="number" min="0" className="form-control mt-1" value={form.requiredAmount} onChange={(e) => setForm({ ...form, requiredAmount: e.target.value })} /></label></div>
                <div className="col-md-6"><label className="form-label small fw-semibold w-100">Received (₹)<input type="number" min="0" className="form-control mt-1" value={form.receivedAmount} onChange={(e) => setForm({ ...form, receivedAmount: e.target.value })} /></label></div>
                <div className="col-12"><label className="form-label small fw-semibold w-100">Summary<textarea className="form-control mt-1" rows="2" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></label></div>
                <div className="col-12"><label className="form-label small fw-semibold w-100">Story<textarea className="form-control mt-1" rows="2" value={form.story} onChange={(e) => setForm({ ...form, story: e.target.value })} /></label></div>
              </div>
            </div>
            <div className="col-md-5">
              <ImageInput label="Card Image" value={form.image} onChange={(url) => setForm({ ...form, image: url })} onError={setError} previewHeight={150} />
              <label className="form-label small fw-semibold w-100 mb-2">Support Type<input className="form-control mt-1" value={form.supportType} onChange={(e) => setForm({ ...form, supportType: e.target.value })} /></label>
              <label className="form-label small fw-semibold w-100 mb-3">Why Help is Needed<textarea className="form-control mt-1" rows="2" value={form.whyHelp} onChange={(e) => setForm({ ...form, whyHelp: e.target.value })} /></label>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={savingId === 'form'}>{form.id ? 'Save Card' : 'Publish Card'}</button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </form>
      )}

      <DataTable
        columns={[
          { key: 'image', header: 'Image', render: (item) => <img src={sanitizeImageUrl(item.image, '/images/thisaigal/thisaigal_community_outreach2.jpeg')} alt={item.title} style={{ width: 64, height: 42, objectFit: 'cover', borderRadius: 6 }} /> },
          { key: 'title', header: 'Request', render: (item) => <div><div className="fw-semibold">{item.title}</div><div className="small text-muted">{item.displayName} · ₹{Number(item.requiredAmount || 0).toLocaleString('en-IN')}</div></div> },
          { key: 'category', header: 'Category' },
          { key: 'location', header: 'Location' },
          { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (item) => (
              <div className="d-flex gap-1 flex-wrap align-items-center">
                <select className="form-select form-select-sm" style={{ width: 'auto' }} value={item.status} disabled={savingId === item.id} onChange={(e) => updateStatus(item.id, e.target.value)}>
                  {[...REQUEST_STATUSES, ...(REQUEST_STATUSES.includes(item.status) ? [] : [item.status])].map((status) => <option key={status}>{status}</option>)}
                </select>
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setForm({ ...EMPTY_HELP_REQUEST, ...item })}>Edit</button>
                <button type="button" className="btn btn-outline-danger btn-sm" disabled={savingId === item.id} onClick={() => handleDelete(item.id)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={requests}
      />
    </div>
  );
}

export function AdminAssistanceRequests() {
  const {
    assistanceRequests,
    setAssistanceRequests,
    urgentDonations,
    setUrgentDonations,
    setRequests,
    recordAudit
  } = useAuth();
  const [selected, setSelected] = useState(null);
  const [editingIntake, setEditingIntake] = useState(null);
  const [publishModal, setPublishModal] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [savingId, setSavingId] = useState(null);

  const handleSaveIntakeEdit = async (e) => {
    e.preventDefault();
    if (!editingIntake) return;
    setError('');
    setMessage('');
    setSavingId(editingIntake.id);
    try {
      const saved = supabaseDataService.isEnabled()
        ? await supabaseDataService.updateAssistanceRequest(editingIntake)
        : editingIntake;
      setAssistanceRequests((items) => items.map((entry) => (String(entry.id) === String(saved.id) ? saved : entry)));
      setSelected(saved);
      setEditingIntake(null);
      recordAudit?.('ASSISTANCE_UPDATED', 'AssistanceRequest', `Updated application ${saved.referenceNumber || saved.id}.`);
      setMessage(`Application ${saved.referenceNumber || saved.id} updated.`);
    } catch (saveError) {
      setError(saveError.message || 'Could not update application details.');
    } finally {
      setSavingId(null);
    }
  };

  const updateIntakeStatus = async (item, status, note) => {
    setError('');
    setMessage('');
    setSavingId(item.id);
    try {
      const saved = supabaseDataService.isEnabled()
        ? await supabaseDataService.updateAssistanceRequestStatus(item.id, status, note, item.updates || [])
        : { ...item, status, updates: [...(item.updates || []), note] };
      setAssistanceRequests((items) => items.map((entry) => (String(entry.id) === String(item.id) ? saved : entry)));
      if (selected && String(selected.id) === String(item.id)) setSelected(saved);
      recordAudit?.('ASSISTANCE_STATUS_UPDATED', 'AssistanceRequest', `Updated intake ${item.referenceNumber || item.id} to ${status}.`);
      setMessage(`Application ${item.referenceNumber || item.id} marked as ${status}.`);
    } catch (saveError) {
      setError(saveError.message || 'Could not update this assistance request.');
    } finally {
      setSavingId(null);
    }
  };

  const openPublishToUrgent = (item) => {
    setError('');
    setPublishModal({
      source: item,
      eyebrow: item.category || 'Urgent need',
      title: `${item.category}: Support for ${item.fullName}`,
      summary: item.situation || item.helpType || `Verified assistance need from ${item.district || 'Tamil Nadu'}.`,
      goalAmount: Number(item.amount || 25000),
      raisedAmount: 0,
      imageUrl: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
      link: '/donate',
      alsoCreateHelpCard: true
    });
  };

  const confirmAcceptAndPublish = async (e) => {
    e.preventDefault();
    if (!publishModal) return;
    const { source } = publishModal;
    setError('');
    setMessage('');
    setSavingId(source.id);
    try {
      const cardId = `urgent-${Date.now()}`;
      const newUrgentCard = {
        id: cardId,
        eyebrow: publishModal.eyebrow.trim() || 'Urgent need',
        title: publishModal.title.trim(),
        summary: publishModal.summary.trim(),
        goalAmount: Math.max(0, Number(publishModal.goalAmount || 0)),
        raisedAmount: Math.max(0, Number(publishModal.raisedAmount || 0)),
        imageUrl: sanitizeImageUrl(publishModal.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg'),
        link: sanitizeNavigationLink(publishModal.link, '/donate'),
        active: true,
        sourceReference: source.referenceNumber || source.id
      };

      let helpCard = null;
      if (publishModal.alsoCreateHelpCard) {
        const helpPayload = {
          id: `hr-${Date.now()}`,
          displayName: `${source.fullName} (${source.district || 'Verified'})`,
          category: source.category || 'Emergency Support',
          categoryKey: categoryToKey(source.category),
          location: source.district || 'Tamil Nadu',
          urgency: 'URGENT',
          status: 'PUBLISHED',
          title: newUrgentCard.title,
          summary: newUrgentCard.summary,
          story: source.situation || newUrgentCard.summary,
          whyHelp: source.whyHelp || 'Verified by trust team.',
          supportType: source.helpType || source.category,
          requiredAmount: newUrgentCard.goalAmount,
          receivedAmount: newUrgentCard.raisedAmount,
          contributors: 0,
          image: newUrgentCard.imageUrl,
          consent: true,
          updates: [`Verified from application ${source.referenceNumber || source.id}.`]
        };
        helpCard = supabaseDataService.isEnabled()
          ? await supabaseDataService.createHelpRequest(helpPayload)
          : helpPayload;
        newUrgentCard.link = `/help-requests/${helpCard.id}`;
      }

      const nextUrgentCards = [newUrgentCard, ...(urgentDonations || [])];
      if (supabaseDataService.isEnabled()) {
        await supabaseDataService.saveSiteSetting('urgent_donations', nextUrgentCards);
      }
      setUrgentDonations(nextUrgentCards);
      if (helpCard) setRequests((prev) => [helpCard, ...prev]);

      const note = 'Accepted by trust admin and published to Urgent Donation cards.';
      const savedIntake = supabaseDataService.isEnabled()
        ? await supabaseDataService.updateAssistanceRequestStatus(source.id, 'PUBLISHED', note, source.updates || [])
        : { ...source, status: 'PUBLISHED', updates: [...(source.updates || []), note] };
      setAssistanceRequests((items) => items.map((entry) => (String(entry.id) === String(source.id) ? savedIntake : entry)));
      if (selected && String(selected.id) === String(source.id)) setSelected(savedIntake);

      recordAudit?.('ASSISTANCE_ACCEPTED_AND_PUBLISHED', 'AssistanceRequest', `Accepted ${source.referenceNumber} and added to Urgent Donation cards.`);
      setMessage(`Accepted ${source.referenceNumber} and added it to the Homepage Urgent Donation cards.`);
      setPublishModal(null);
    } catch (err) {
      setError(err.message || 'Could not accept and publish this request.');
    } finally {
      setSavingId(null);
    }
  };

  const deleteIntake = async (item) => {
    setError('');
    setMessage('');
    setSavingId(item.id);
    try {
      if (supabaseDataService.isEnabled()) {
        await supabaseDataService.deleteAssistanceRequest(item.id);
      }
      setAssistanceRequests((items) => items.filter((entry) => String(entry.id) !== String(item.id)));
      if (selected && String(selected.id) === String(item.id)) setSelected(null);
      setMessage('Application deleted.');
    } catch (err) {
      setError(err.message || 'Could not delete this application.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <SectionHeader
        eyebrow="Urgent Aid · Applicant Intake (/request-assistance)"
        title="Assistance & Urgent Aid Applications"
        description="View everyone who applied for urgent assistance. Accept privately, or choose 'Accept & Add to Urgent Cards' only if you want it shown on the public Urgent Donation Requirements section."
      />
      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      {publishModal && (
        <form className="card ngo-card p-4 mb-4 border-success" onSubmit={confirmAcceptAndPublish}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <span className="admin-eyebrow">Optional Public Card Creation</span>
              <h5 className="fw-bold text-ngo-primary mb-0">Accept &amp; Add to Urgent Donation Cards ({publishModal.source.referenceNumber})</h5>
            </div>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setPublishModal(null)} />
          </div>
          <div className="row g-3">
            <div className="col-md-7">
              <div className="row g-2">
                <div className="col-md-5"><label className="form-label small fw-semibold w-100">Badge<input className="form-control mt-1" value={publishModal.eyebrow} onChange={(e) => setPublishModal({ ...publishModal, eyebrow: e.target.value })} /></label></div>
                <div className="col-md-7"><label className="form-label small fw-semibold w-100">Public Card Title *<input className="form-control mt-1" required value={publishModal.title} onChange={(e) => setPublishModal({ ...publishModal, title: e.target.value })} /></label></div>
                <div className="col-12"><label className="form-label small fw-semibold w-100">Public Summary *<textarea className="form-control mt-1" rows="3" required value={publishModal.summary} onChange={(e) => setPublishModal({ ...publishModal, summary: e.target.value })} /></label></div>
                <div className="col-md-6"><label className="form-label small fw-semibold w-100">Goal Amount (₹)<input type="number" min="0" className="form-control mt-1" value={publishModal.goalAmount} onChange={(e) => setPublishModal({ ...publishModal, goalAmount: e.target.value })} /></label></div>
                <div className="col-md-6"><label className="form-label small fw-semibold w-100">Donate Link<input className="form-control mt-1" value={publishModal.link} onChange={(e) => setPublishModal({ ...publishModal, link: e.target.value })} /></label></div>
              </div>
            </div>
            <div className="col-md-5">
              <ImageInput label="Card Image" value={publishModal.imageUrl} onChange={(url) => setPublishModal({ ...publishModal, imageUrl: url })} onError={setError} previewHeight={130} />
              <div className="form-check my-2">
                <input id="alsoHelpCard" type="checkbox" className="form-check-input" checked={publishModal.alsoCreateHelpCard} onChange={(e) => setPublishModal({ ...publishModal, alsoCreateHelpCard: e.target.checked })} />
                <label htmlFor="alsoHelpCard" className="form-check-label small fw-semibold">Also publish to /help-requests page</label>
              </div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={savingId === publishModal.source.id}>Confirm &amp; Add Card</button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setPublishModal(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </form>
      )}

      {selected && (
        <div className="card ngo-card p-4 mb-4">
          <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
            <div>
              <span className="admin-eyebrow">Applicant Full Profile · {selected.referenceNumber}</span>
              <h4 className="fw-bold text-ngo-primary mb-0">{selected.fullName}</h4>
            </div>
            <div className="d-flex gap-2 align-items-center">
              <StatusBadge status={selected.status} />
              <button type="button" className="btn-close" aria-label="Close" onClick={() => setSelected(null)} />
            </div>
          </div>
          <div className="row g-3 small mb-3">
            <div className="col-md-4"><strong>Phone:</strong> {selected.phone || '—'}</div>
            <div className="col-md-4"><strong>Email:</strong> {selected.email || '—'}</div>
            <div className="col-md-4"><strong>District:</strong> {selected.district || '—'}</div>
            <div className="col-md-4"><strong>Age / Family:</strong> {selected.age || '—'} yrs · {selected.familyMembers || '—'} members</div>
            <div className="col-md-4"><strong>Category:</strong> {selected.category}</div>
            <div className="col-md-4"><strong>Required Amount:</strong> ₹{Number(selected.amount || 0).toLocaleString('en-IN')}</div>
            <div className="col-12"><strong>Private Address:</strong> {selected.address || '—'}</div>
            <div className="col-12"><strong>Situation:</strong> {selected.situation || '—'}</div>
            <div className="col-md-6"><strong>Why Help Needed:</strong> {selected.whyHelp || '—'}</div>
            <div className="col-md-6"><strong>Type of Help Required:</strong> {selected.helpType || '—'}</div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button className="btn btn-outline-primary btn-sm" onClick={() => setEditingIntake({ ...selected })}>Edit Details</button>
            <button className="btn btn-outline-secondary btn-sm" disabled={savingId === selected.id} onClick={() => updateIntakeStatus(selected, 'UNDER_REVIEW', 'Reviewed by trust coordinator.')}>Mark Under Review</button>
            <button className="btn btn-outline-success btn-sm" disabled={savingId === selected.id} onClick={() => updateIntakeStatus(selected, 'VERIFIED', 'Accepted by trust team (kept private).')}>Accept (Private Only)</button>
            <button className="btn btn-ngo-primary btn-sm" disabled={savingId === selected.id} onClick={() => openPublishToUrgent(selected)}>Accept &amp; Add to Urgent Cards</button>
            <button className="btn btn-outline-danger btn-sm" disabled={savingId === selected.id} onClick={() => updateIntakeStatus(selected, 'REJECTED', 'Closed after verification review.')}>Reject</button>
          </div>
          {editingIntake && String(editingIntake.id) === String(selected.id) && (
            <form className="mt-3 pt-3 border-top" onSubmit={handleSaveIntakeEdit}>
              <div className="row g-2">
                <div className="col-md-4"><label className="form-label small fw-semibold w-100">Full Name *<input className="form-control mt-1" required value={editingIntake.fullName || ''} onChange={(e) => setEditingIntake({ ...editingIntake, fullName: e.target.value })} /></label></div>
                <div className="col-md-4"><label className="form-label small fw-semibold w-100">Phone<input className="form-control mt-1" value={editingIntake.phone || ''} onChange={(e) => setEditingIntake({ ...editingIntake, phone: e.target.value })} /></label></div>
                <div className="col-md-4"><label className="form-label small fw-semibold w-100">Email<input type="email" className="form-control mt-1" value={editingIntake.email || ''} onChange={(e) => setEditingIntake({ ...editingIntake, email: e.target.value })} /></label></div>
                <div className="col-md-4"><label className="form-label small fw-semibold w-100">District<input className="form-control mt-1" value={editingIntake.district || ''} onChange={(e) => setEditingIntake({ ...editingIntake, district: e.target.value })} /></label></div>
                <div className="col-md-4"><label className="form-label small fw-semibold w-100">Category<input className="form-control mt-1" value={editingIntake.category || ''} onChange={(e) => setEditingIntake({ ...editingIntake, category: e.target.value })} /></label></div>
                <div className="col-md-4"><label className="form-label small fw-semibold w-100">Required Amount (₹)<input type="number" min="0" className="form-control mt-1" value={editingIntake.amount ?? 0} onChange={(e) => setEditingIntake({ ...editingIntake, amount: e.target.value })} /></label></div>
                <div className="col-md-6"><label className="form-label small fw-semibold w-100">Private Address<input className="form-control mt-1" value={editingIntake.address || ''} onChange={(e) => setEditingIntake({ ...editingIntake, address: e.target.value })} /></label></div>
                <div className="col-md-6"><label className="form-label small fw-semibold w-100">Type of Help Required<input className="form-control mt-1" value={editingIntake.helpType || ''} onChange={(e) => setEditingIntake({ ...editingIntake, helpType: e.target.value })} /></label></div>
                <div className="col-12"><label className="form-label small fw-semibold w-100">Situation<textarea rows="2" className="form-control mt-1" value={editingIntake.situation || ''} onChange={(e) => setEditingIntake({ ...editingIntake, situation: e.target.value })} /></label></div>
              </div>
              <div className="d-flex gap-2 mt-2">
                <button type="submit" className="btn btn-ngo-primary btn-sm" disabled={savingId === editingIntake.id}>Save Application Changes</button>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditingIntake(null)}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}

      <DataTable
        columns={[
          { key: 'referenceNumber', header: 'Reference', render: (item) => <code>{item.referenceNumber || item.id}</code> },
          {
            key: 'fullName',
            header: 'Applicant & Contact',
            render: (item) => (
              <div>
                <div className="fw-semibold">{item.fullName}</div>
                <div className="small text-muted">{item.phone || '—'}{item.email ? ` · ${item.email}` : ''}</div>
              </div>
            )
          },
          {
            key: 'category',
            header: 'Need & District',
            render: (item) => (
              <div>
                <div>{item.category}</div>
                <div className="small text-muted">{item.district || '—'} · ₹{Number(item.amount || 0).toLocaleString('en-IN')}</div>
              </div>
            )
          },
          { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (item) => (
              <div className="d-flex gap-1 flex-wrap">
                <button className="btn btn-outline-primary btn-sm" onClick={() => setSelected(item)}>View Details</button>
                <button className="btn btn-outline-success btn-sm" disabled={savingId === item.id} onClick={() => updateIntakeStatus(item, 'VERIFIED', 'Accepted by trust team (kept private).')}>Accept</button>
                <button className="btn btn-ngo-teal btn-sm" disabled={savingId === item.id} onClick={() => openPublishToUrgent(item)}>+ Urgent Card</button>
                <button className="btn btn-outline-danger btn-sm" disabled={savingId === item.id} onClick={() => deleteIntake(item)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={assistanceRequests}
      />
    </div>
  );
}

export function AdminPartnerships() {
  const { partnerships, setPartnerships } = useAuth();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const changeStatus = async (item, status) => {
    setError('');
    setMessage('');
    setSavingId(item.id);
    try {
      const saved = await supabaseDataService.updatePartnershipStatus(item.id, status);
      setPartnerships((list) => list.map((p) => (String(p.id) === String(saved.id) ? saved : p)));
    } catch (err) {
      setError(err.message || 'Could not update partnership status.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setMessage('');
    setSavingId(editing.id);
    try {
      const saved = await supabaseDataService.updatePartnership(editing);
      setPartnerships((list) => list.map((p) => (String(p.id) === String(saved.id) ? saved : p)));
      setEditing(null);
      setMessage('Partnership record updated.');
    } catch (err) {
      setError(err.message || 'Could not update partnership record.');
    } finally {
      setSavingId(null);
    }
  };

  const remove = async (id) => {
    setError('');
    setMessage('');
    setSavingId(id);
    try {
      await supabaseDataService.deletePartnership(id);
      setPartnerships((list) => list.filter((p) => String(p.id) !== String(id)));
      if (editing && String(editing.id) === String(id)) setEditing(null);
      setMessage('Partnership deleted.');
    } catch (err) {
      setError(err.message || 'Could not delete partnership enquiry.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <SectionHeader eyebrow="Community & Inbox" title="CSR & Institutional Partnerships" description="Review, edit, update status, or delete partnership proposals submitted from the Partnerships page." />
      {message && <div className="alert alert-success py-2 small">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}
      {editing && (
        <form className="card ngo-card p-4 mb-4 border-primary" onSubmit={handleSave}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-ngo-primary mb-0">Edit Partnership · {editing.organisationName}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setEditing(null)} />
          </div>
          <div className="row g-2">
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Organisation *<input className="form-control mt-1" required value={editing.organisationName || ''} onChange={(e) => setEditing({ ...editing, organisationName: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Contact Person *<input className="form-control mt-1" required value={editing.contactPerson || ''} onChange={(e) => setEditing({ ...editing, contactPerson: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Email *<input type="email" className="form-control mt-1" required value={editing.contactEmail || ''} onChange={(e) => setEditing({ ...editing, contactEmail: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Phone<input className="form-control mt-1" value={editing.contactPhone || ''} onChange={(e) => setEditing({ ...editing, contactPhone: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Partnership Type<input className="form-control mt-1" value={editing.partnershipType || ''} onChange={(e) => setEditing({ ...editing, partnershipType: e.target.value })} /></label></div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold w-100">Status
                <select className="form-select mt-1" value={editing.status || 'NEW'} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  {['NEW', 'REVIEWED', 'APPROVED', 'CLOSED'].map((st) => <option key={st}>{st}</option>)}
                </select>
              </label>
            </div>
            <div className="col-12"><label className="form-label small fw-semibold w-100">Proposal Summary<textarea rows="2" className="form-control mt-1" value={editing.proposalSummary || ''} onChange={(e) => setEditing({ ...editing, proposalSummary: e.target.value })} /></label></div>
          </div>
          <div className="d-flex gap-2 mt-2">
            <button type="submit" className="btn btn-ngo-primary btn-sm" disabled={savingId === editing.id}>Save Changes</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}
      <DataTable
        columns={[
          { key: 'organisationName', header: 'Organisation', render: (p) => <div><div className="fw-semibold">{p.organisationName}</div><div className="small text-muted">{p.partnershipType}</div></div> },
          { key: 'contactPerson', header: 'Contact', render: (p) => <div><div>{p.contactPerson}</div><div className="small text-muted">{p.contactEmail}{p.contactPhone ? ` · ${p.contactPhone}` : ''}</div></div> },
          { key: 'proposalSummary', header: 'Proposal', render: (p) => <span className="small">{p.proposalSummary || '—'}</span> },
          { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (p) => (
              <div className="d-flex gap-1 flex-wrap">
                <button className="btn btn-outline-primary btn-sm" onClick={() => setEditing({ ...p })}>Edit</button>
                <select className="form-select form-select-sm" style={{ width: 'auto' }} value={p.status} disabled={savingId === p.id} onChange={(e) => changeStatus(p, e.target.value)}>
                  {['NEW', 'REVIEWED', 'APPROVED', 'CLOSED'].map((st) => <option key={st}>{st}</option>)}
                </select>
                <button className="btn btn-outline-danger btn-sm" disabled={savingId === p.id} onClick={() => remove(p.id)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={partnerships}
      />
    </div>
  );
}

export function AdminEnquiries() {
  const { enquiries, setEnquiries } = useAuth();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const changeStatus = async (item, status) => {
    setError('');
    setMessage('');
    setSavingId(item.id);
    try {
      const saved = await supabaseDataService.updateContactMessageStatus(item.id, status);
      setEnquiries((list) => list.map((e) => (String(e.id) === String(saved.id) ? saved : e)));
    } catch (err) {
      setError(err.message || 'Could not update enquiry status.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setMessage('');
    setSavingId(editing.id);
    try {
      const saved = await supabaseDataService.updateContactMessage(editing);
      setEnquiries((list) => list.map((item) => (String(item.id) === String(saved.id) ? saved : item)));
      setEditing(null);
      setMessage('Enquiry updated.');
    } catch (err) {
      setError(err.message || 'Could not update enquiry.');
    } finally {
      setSavingId(null);
    }
  };

  const remove = async (id) => {
    setError('');
    setMessage('');
    setSavingId(id);
    try {
      await supabaseDataService.deleteContactMessage(id);
      setEnquiries((list) => list.filter((e) => String(e.id) !== String(id)));
      if (editing && String(editing.id) === String(id)) setEditing(null);
      setMessage('Enquiry deleted.');
    } catch (err) {
      setError(err.message || 'Could not delete enquiry.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <SectionHeader eyebrow="Community & Inbox" title="Contact Enquiries" description="Read, edit, update status, or delete messages submitted through the public Contact Us form." />
      {message && <div className="alert alert-success py-2 small">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}
      {editing && (
        <form className="card ngo-card p-4 mb-4 border-primary" onSubmit={handleSave}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-ngo-primary mb-0">Edit Enquiry · {editing.name}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setEditing(null)} />
          </div>
          <div className="row g-2">
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Sender Name *<input className="form-control mt-1" required value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Email *<input type="email" className="form-control mt-1" required value={editing.email || ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Phone<input className="form-control mt-1" value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></label></div>
            <div className="col-md-8"><label className="form-label small fw-semibold w-100">Subject<input className="form-control mt-1" value={editing.subject || ''} onChange={(e) => setEditing({ ...editing, subject: e.target.value })} /></label></div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold w-100">Status
                <select className="form-select mt-1" value={editing.status || 'UNREAD'} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  {['UNREAD', 'REPLIED', 'CLOSED'].map((st) => <option key={st}>{st}</option>)}
                </select>
              </label>
            </div>
            <div className="col-12"><label className="form-label small fw-semibold w-100">Message *<textarea rows="2" className="form-control mt-1" required value={editing.message || ''} onChange={(e) => setEditing({ ...editing, message: e.target.value })} /></label></div>
          </div>
          <div className="d-flex gap-2 mt-2">
            <button type="submit" className="btn btn-ngo-primary btn-sm" disabled={savingId === editing.id}>Save Changes</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}
      <DataTable
        columns={[
          { key: 'name', header: 'Sender', render: (e) => <div><div className="fw-semibold">{e.name}</div><div className="small text-muted">{e.email}{e.phone ? ` · ${e.phone}` : ''}</div></div> },
          { key: 'subject', header: 'Message', render: (e) => <div><div className="fw-semibold small">{e.subject || 'General Enquiry'}</div><div className="small text-muted">{e.message}</div></div> },
          { key: 'status', header: 'Status', render: (e) => <StatusBadge status={e.status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (e) => (
              <div className="d-flex gap-1 flex-wrap">
                <button className="btn btn-outline-secondary btn-sm" onClick={() => setEditing({ ...e })}>Edit</button>
                <button className="btn btn-outline-primary btn-sm" disabled={savingId === e.id} onClick={() => changeStatus(e, e.status === 'REPLIED' ? 'UNREAD' : 'REPLIED')}>
                  {e.status === 'REPLIED' ? 'Mark Unread' : 'Mark Replied'}
                </button>
                <button className="btn btn-outline-danger btn-sm" disabled={savingId === e.id} onClick={() => remove(e.id)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={enquiries}
      />
    </div>
  );
}

export function AdminSubscribers() {
  const { subscribers, setSubscribers } = useAuth();
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  const toggleActive = async (item) => {
    setError('');
    setSavingId(item.id);
    try {
      const saved = await supabaseDataService.updateSubscriberStatus(item.id, item.active === false);
      setSubscribers((list) => list.map((s) => (String(s.id) === String(saved.id) ? saved : s)));
    } catch (err) {
      setError(err.message || 'Could not update subscriber status.');
    } finally {
      setSavingId(null);
    }
  };

  const remove = async (id) => {
    setError('');
    setSavingId(id);
    try {
      await supabaseDataService.deleteSubscriber(id);
      setSubscribers((list) => list.filter((s) => String(s.id) !== String(id)));
    } catch (err) {
      setError(err.message || 'Could not remove subscriber.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <SectionHeader eyebrow="Community & Inbox" title="Newsletter Subscribers" description="Manage subscriber status or remove email addresses subscribed from the Homepage newsletter form." />
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <DataTable
        columns={[
          { key: 'email', header: 'Email' },
          { key: 'active', header: 'Status', render: (s) => <span className={`badge ${s.active !== false ? 'bg-success' : 'bg-secondary'}`}>{s.active !== false ? 'Subscribed' : 'Paused'}</span> },
          { key: 'subscribedAt', header: 'Subscribed On', render: (s) => (s.subscribedAt ? String(s.subscribedAt).slice(0, 10) : '—') },
          {
            key: 'actions',
            header: 'Actions',
            render: (s) => (
              <div className="d-flex gap-1">
                <button className="btn btn-outline-primary btn-sm" disabled={savingId === s.id} onClick={() => toggleActive(s)}>
                  {s.active !== false ? 'Pause' : 'Activate'}
                </button>
                <button className="btn btn-outline-danger btn-sm" disabled={savingId === s.id} onClick={() => remove(s.id)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={subscribers}
      />
    </div>
  );
}

export function AdminContributions() {
  const { contributions, setContributions } = useAuth();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const updateStatus = async (item, status) => {
    setError('');
    setMessage('');
    setSavingId(item.id);
    try {
      const saved = supabaseDataService.isEnabled()
        ? await supabaseDataService.updateContributionStatus(item.id, status)
        : { ...item, status };
      setContributions((list) => list.map((c) => (String(c.id) === String(item.id) ? saved : c)));
      setMessage('Help pledge status updated.');
    } catch (err) {
      setError(err.message || 'Could not update contribution pledge.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveContribution = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setMessage('');
    setSavingId(editing.id);
    try {
      const saved = supabaseDataService.isEnabled()
        ? await supabaseDataService.updateContribution(editing)
        : editing;
      setContributions((list) => list.map((c) => (String(c.id) === String(saved.id) ? saved : c)));
      setEditing(null);
      setMessage('Help pledge updated.');
    } catch (err) {
      setError(err.message || 'Could not update contribution pledge.');
    } finally {
      setSavingId(null);
    }
  };

  const remove = async (id) => {
    setError('');
    setMessage('');
    setSavingId(id);
    try {
      if (supabaseDataService.isEnabled()) {
        await supabaseDataService.deleteContribution(id);
      }
      setContributions((list) => list.filter((c) => String(c.id) !== String(id)));
      if (editing && String(editing.id) === String(id)) setEditing(null);
      setMessage('Help pledge deleted.');
    } catch (err) {
      setError(err.message || 'Could not delete contribution pledge.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <SectionHeader eyebrow="Urgent Aid · Help Pledges" title="Willingness-to-Help Pledges" description="Review, edit, verify, or delete offers submitted via the 'I want to help' form on public Help Request pages." />
      {message && <div className="alert alert-success py-2 small">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}
      {editing && (
        <form className="card ngo-card p-4 mb-4 border-primary" onSubmit={handleSaveContribution}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold text-ngo-primary mb-0">Edit Help Pledge</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setEditing(null)} />
          </div>
          <div className="row g-2">
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Supporter Name *<input className="form-control mt-1" required value={editing.donorName || ''} onChange={(e) => setEditing({ ...editing, donorName: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Email *<input type="email" className="form-control mt-1" required value={editing.email || ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Phone<input className="form-control mt-1" value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Support Type<input className="form-control mt-1" value={editing.type || editing.supportType || ''} onChange={(e) => setEditing({ ...editing, type: e.target.value, supportType: e.target.value })} /></label></div>
            <div className="col-md-4"><label className="form-label small fw-semibold w-100">Pledged Amount (₹)<input type="number" min="0" className="form-control mt-1" value={editing.amount ?? editing.pledgedAmount ?? 0} onChange={(e) => setEditing({ ...editing, amount: e.target.value, pledgedAmount: e.target.value })} /></label></div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold w-100">Status
                <select className="form-select mt-1" value={editing.status || 'PENDING_VERIFICATION'} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  {['PENDING_VERIFICATION', 'VERIFIED', 'COMPLETED', 'CANCELLED'].map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </label>
            </div>
            <div className="col-12"><label className="form-label small fw-semibold w-100">Message<textarea rows="2" className="form-control mt-1" value={editing.message || ''} onChange={(e) => setEditing({ ...editing, message: e.target.value })} /></label></div>
          </div>
          <div className="d-flex gap-2 mt-2">
            <button type="submit" className="btn btn-ngo-primary btn-sm" disabled={savingId === editing.id}>Save Pledge Changes</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}
      <DataTable
        columns={[
          { key: 'donorName', header: 'Supporter', render: (c) => <div><div className="fw-semibold">{c.donorName}{c.anonymousPublic ? ' (Anon)' : ''}</div><div className="small text-muted">{c.email}{c.phone ? ` · ${c.phone}` : ''}</div></div> },
          { key: 'type', header: 'Support Type', render: (c) => <div><div>{c.type || c.supportType}</div><div className="small text-muted">{c.message || ''}</div></div> },
          { key: 'amount', header: 'Pledged', render: (c) => `₹${Number(c.amount || c.pledgedAmount || 0).toLocaleString('en-IN')}` },
          { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
          {
            key: 'actions',
            header: 'Actions',
            render: (c) => (
              <div className="d-flex gap-1">
                <button className="btn btn-outline-primary btn-sm" onClick={() => setEditing({ ...c })}>Edit</button>
                <button className="btn btn-outline-success btn-sm" disabled={savingId === c.id} onClick={() => updateStatus(c, 'VERIFIED')}>Verify</button>
                <button className="btn btn-outline-danger btn-sm" disabled={savingId === c.id} onClick={() => remove(c.id)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={contributions}
      />
    </div>
  );
}

const EMPTY_ACTIVITY = {
  id: null,
  title: '',
  category: 'Community outreach',
  date: new Date().toISOString().slice(0, 10),
  location: 'Villuppuram, Tamil Nadu',
  description: '',
  imageUrl: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
  published: true
};

export function AdminActivities() {
  const { activities, setActivities } = useAuth();
  const [form, setForm] = useState({ ...EMPTY_ACTIVITY });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      setError('Activity title and description are required.');
      return;
    }
    setError('');
    setMessage('');
    setSaving(true);
    const isNew = !form.id;
    try {
      const imageUrl = sanitizeImageUrl(form.imageUrl || form.image, '/images/thisaigal/thisaigal_community_outreach2.jpeg');
      const payload = {
        ...form,
        id: isNew ? `activity-${Date.now()}` : form.id,
        title: form.title.trim(),
        category: form.category.trim() || 'Community outreach',
        date: form.date || new Date().toISOString().slice(0, 10),
        location: form.location.trim() || 'Villuppuram, Tamil Nadu',
        description: form.description.trim(),
        imageUrl,
        image: imageUrl,
        published: form.published !== false
      };
      const saved = supabaseDataService.isEnabled()
        ? (isNew ? await supabaseDataService.createActivity(payload) : await supabaseDataService.updateActivity(payload))
        : payload;
      setActivities((prev) => (isNew ? [saved, ...prev] : prev.map((a) => (String(a.id) === String(saved.id) ? saved : a))));
      setForm({ ...EMPTY_ACTIVITY, date: new Date().toISOString().slice(0, 10) });
      setMessage(isNew ? 'Activity card added and published.' : 'Activity card updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save this activity card.');
    } finally {
      setSaving(false);
    }
  };

  const removeActivity = async (item) => {
    setError('');
    setMessage('');
    try {
      if (supabaseDataService.isEnabled()) {
        await supabaseDataService.deleteActivity(item.id);
      }
      setActivities((prev) => prev.filter((a) => String(a.id) !== String(item.id)));
      if (form.id && String(form.id) === String(item.id)) {
        setForm({ ...EMPTY_ACTIVITY, date: new Date().toISOString().slice(0, 10) });
      }
      setMessage('Activity card deleted.');
    } catch (delError) {
      setError(delError.message || 'Could not delete this activity card.');
    }
  };

  return (
    <div>
      <SectionHeader
        eyebrow="Website & Media · /activities"
        title="Activity Cards Management"
        description="Add, edit, change photos, or delete field activity cards shown on the public Our Activities page."
      />
      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form className="card ngo-card p-4 mb-4" onSubmit={handleSubmit}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold text-ngo-primary mb-0">{form.id ? `Edit Activity: ${form.title}` : 'Add New Activity Card'}</h5>
          {form.id && (
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setForm({ ...EMPTY_ACTIVITY, date: new Date().toISOString().slice(0, 10) })}>
              Cancel Edit
            </button>
          )}
        </div>
        <div className="row g-3">
          <div className="col-md-7">
            <div className="row g-2">
              <div className="col-12">
                <label className="form-label small fw-semibold w-100">
                  Activity Title *
                  <input className="form-control mt-1" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Community medical assistance camp" />
                </label>
              </div>
              <div className="col-md-5">
                <label className="form-label small fw-semibold w-100">
                  Category
                  <input className="form-control mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Medical assistance" />
                </label>
              </div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold w-100">
                  Date
                  <input type="date" className="form-control mt-1" value={form.date || ''} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </label>
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold w-100">
                  Location
                  <input className="form-control mt-1" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </label>
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold w-100">
                  Description *
                  <textarea rows="3" className="form-control mt-1" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </label>
              </div>
            </div>
          </div>
          <div className="col-md-5">
            <ImageInput
              label="Activity Card Image"
              value={form.imageUrl || form.image || ''}
              onChange={(url) => setForm({ ...form, imageUrl: url, image: url })}
              onError={setError}
              previewHeight={140}
            />
            <div className="form-check my-2">
              <input id="activityPubCheck" type="checkbox" className="form-check-input" checked={form.published !== false} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
              <label htmlFor="activityPubCheck" className="form-check-label small fw-semibold">Published on /activities</label>
            </div>
            <button className="btn btn-ngo-primary w-100" disabled={saving}>
              {form.id ? 'Save Activity Changes' : '+ Add Activity Card'}
            </button>
          </div>
        </div>
      </form>
      <DataTable
        columns={[
          {
            key: 'image',
            header: 'Image',
            render: (r) => <img src={sanitizeImageUrl(r.imageUrl || r.image, '/images/thisaigal/thisaigal_community_outreach2.jpeg')} alt={r.title} style={{ width: 64, height: 42, objectFit: 'cover', borderRadius: 6 }} />
          },
          { key: 'title', header: 'Activity', render: (r) => <div><div className="fw-semibold">{r.title}</div><div className="small text-muted">{r.description}</div></div> },
          { key: 'category', header: 'Category' },
          { key: 'date', header: 'Date & Location', render: (r) => <div><div>{r.date || '—'}</div><div className="small text-muted">{r.location || '—'}</div></div> },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setForm({ ...EMPTY_ACTIVITY, ...r, imageUrl: r.imageUrl || r.image || '/images/thisaigal/thisaigal_community_outreach2.jpeg' })}
                >
                  Edit
                </button>
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => removeActivity(r)}>Delete</button>
              </div>
            )
          }
        ]}
        rows={activities}
      />
    </div>
  );
}
