import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { BANNER_POSTERS, POSTER_IMAGE_OPTIONS } from '../../data/platformData';
import { sanitizeImageUrl, sanitizeNavigationLink } from '../../utils/security';
import { supabaseDataService } from '../../services/supabaseDataService';

const SECTIONS = [
  { key: 'programmes', label: 'Programme cards', imageKey: 'heroImageUrl', descriptionKey: 'shortDescription', nameKey: 'title' },
  { key: 'institutions', label: 'Institution cards', imageKey: 'heroImageUrl', descriptionKey: 'tagline', nameKey: 'name' },
  { key: 'campaigns', label: 'Campaign cards', imageKey: 'imageUrl', descriptionKey: 'summary', nameKey: 'title' },
  { key: 'news', label: 'News cards', imageKey: 'imageUrl', descriptionKey: 'summary', nameKey: 'title' }
];

const CTA_LINK_PRESETS = [
  { label: 'Donate (General)', value: '/donate' },
  { label: 'Donate — Monsoon Shelter Campaign', value: '/donate?campaign=1' },
  { label: 'Donate — School Kits Campaign', value: '/donate?campaign=2' },
  { label: 'All Campaigns', value: '/campaigns' },
  { label: 'Women FPO Campaign', value: '/campaigns/women-fpo-seed-fund' },
  { label: 'Help Requests', value: '/help-requests' },
  { label: 'Request Assistance', value: '/request-assistance' },
  { label: 'Become a Volunteer', value: '/get-involved/volunteer' },
  { label: 'Our Programmes', value: '/programmes' }
];

const EMPTY_POSTER = {
  id: '',
  eyebrow: 'Featured Initiative',
  title: '',
  description: '',
  location: 'Villuppuram, Tamil Nadu',
  urgentNote: 'Help close the remaining goal',
  ctaText: 'Support Campaign',
  ctaLink: '/donate',
  imageUrl: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
  active: true
};

function Field({ label, ...props }) {
  return (
    <label className="form-label small fw-semibold mb-2 w-100">
      {label}
      <input className="form-control mt-1" {...props} />
    </label>
  );
}

function ImageField({ label, value, onChange, onError }) {
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { publicUrl } = await supabaseDataService.uploadAdminImage(file);
      onChange(publicUrl);
      onError?.('');
    } catch (uploadError) {
      onError?.(uploadError.message || 'Image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="mb-2">
      <Field
        label={label}
        type="text"
        placeholder="/images/... or https://..."
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="row g-2 align-items-center">
        <div className="col-sm-7">
          <select
            className="form-select form-select-sm"
            aria-label="Choose a library image"
            value={POSTER_IMAGE_OPTIONS.some((opt) => opt.url === value) ? value : ''}
            onChange={(e) => { if (e.target.value) onChange(e.target.value); }}
          >
            <option value="">Choose from NGO photo library...</option>
            {POSTER_IMAGE_OPTIONS.map((opt) => (
              <option key={opt.url} value={opt.url}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="col-sm-5">
          <label className="btn btn-outline-primary btn-sm w-100 mb-0">
            {uploading ? 'Uploading…' : 'Upload image'}
            <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={uploading} onChange={handleFileUpload} />
          </label>
        </div>
      </div>
      <small className="text-muted">JPEG, PNG, or WEBP; up to 5 MB. Uploaded images are stored in Supabase.</small>
    </div>
  );
}

export default function AdminContent() {
  const auth = useAuth();
  const [active, setActive] = useState('posters');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const section = SECTIONS.find((item) => item.key === active);
  const items = section ? auth[section.key] : [];
  const [draft, setDraft] = useState(null);
  const [posterDraft, setPosterDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [rotationSeconds, setRotationSeconds] = useState(auth.homeBanner?.rotationSeconds || 3);
  const [autoRotate, setAutoRotate] = useState(auth.homeBanner?.autoRotate !== false);

  const orderedPosters = [...(auth.bannerPosters || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  useEffect(() => {
    setRotationSeconds(auth.homeBanner?.rotationSeconds || 3);
    setAutoRotate(auth.homeBanner?.autoRotate !== false);
  }, [auth.homeBanner]);

  const notify = (text) => {
    setError('');
    setMessage(text);
  };

  const switchTab = (key) => {
    setActive(key);
    setDraft(null);
    setPosterDraft(null);
    setError('');
  };

  const saveItem = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await supabaseDataService.updateContentCard(active, draft);
      auth[`set${active[0].toUpperCase()}${active.slice(1)}`]((current) => current.map((item) => (
        String(item.id) === String(updated.id) ? { ...item, ...updated } : item
      )));
      setDraft(null);
      notify('Content saved to Supabase and published on the website.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save this content.');
    } finally {
      setSaving(false);
    }
  };

  const saveBanner = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('home_banner', draft || auth.homeBanner);
      auth.setHomeBanner(saved);
      setDraft(null);
      notify('Homepage hero banner saved to Supabase.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save the homepage banner.');
    } finally {
      setSaving(false);
    }
  };

  const saveRotationSettings = async (e) => {
    e.preventDefault();
    const safeSeconds = Math.max(1, Math.min(30, Number(rotationSeconds) || 3));
    const updated = { ...auth.homeBanner, rotationSeconds: safeSeconds, autoRotate };
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('home_banner', updated);
      auth.setHomeBanner(saved);
      setRotationSeconds(safeSeconds);
      notify(`Poster rotation saved: ${autoRotate ? `changes every ${safeSeconds}s` : 'auto-rotation paused'}.`);
    } catch (saveError) {
      setError(saveError.message || 'Could not save poster rotation settings.');
    } finally {
      setSaving(false);
    }
  };

  const savePosters = async (nextPosters, successMessage) => {
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('banner_posters', nextPosters);
      auth.setBannerPosters(Array.isArray(saved) ? saved : nextPosters);
      notify(successMessage);
      return true;
    } catch (saveError) {
      setError(saveError.message || 'Could not save homepage posters.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const savePoster = async (e) => {
    e.preventDefault();
    if (!posterDraft?.title?.trim() || !posterDraft?.description?.trim()) {
      setError('Please enter both a poster title and description.');
      return;
    }
    const isNew = !posterDraft.id;
    const normalized = {
      ...EMPTY_POSTER,
      ...posterDraft,
      id: isNew ? `poster-${Date.now()}` : posterDraft.id,
      title: posterDraft.title.trim(),
      eyebrow: posterDraft.eyebrow?.trim() || 'Featured Initiative',
      description: posterDraft.description.trim(),
      location: posterDraft.location?.trim() || '',
      urgentNote: posterDraft.urgentNote?.trim() || '',
      ctaText: posterDraft.ctaText?.trim() || 'Support Campaign',
      ctaLink: sanitizeNavigationLink(posterDraft.ctaLink, '/donate'),
      imageUrl: sanitizeImageUrl(posterDraft.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')
    };

    const next = isNew
      ? [...orderedPosters, { ...normalized, order: orderedPosters.length + 1 }]
      : orderedPosters.map((item) => (item.id === normalized.id ? { ...item, ...normalized } : item));
    if (await savePosters(next, isNew ? 'New banner poster saved to the homepage carousel.' : 'Banner poster updated.')) {
      setPosterDraft(null);
    }
  };

  const togglePosterActive = async (id) => {
    const next = orderedPosters.map((item) => (
      item.id === id ? { ...item, active: item.active === false } : item
    ));
    await savePosters(next, 'Poster visibility saved.');
  };

  const movePoster = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedPosters.length) return;
    const reordered = [...orderedPosters];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    await savePosters(reordered.map((item, idx) => ({ ...item, order: idx + 1 })), 'Poster display order saved.');
  };

  const duplicatePoster = async (poster) => {
    const copy = {
      ...poster,
      id: `poster-${Date.now()}`,
      title: `${poster.title} (Copy)`,
      order: orderedPosters.length + 1
    };
    if (await savePosters([...orderedPosters, copy], 'Poster duplicated. Update its title, description, or image and save.')) {
      setPosterDraft(copy);
    }
  };

  const deletePoster = async (id) => {
    const next = orderedPosters
      .filter((item) => item.id !== id)
      .map((item, idx) => ({ ...item, order: idx + 1 }));
    if (await savePosters(next, 'Poster removed from the homepage.')) {
      if (posterDraft?.id === id) setPosterDraft(null);
    }
  };

  const resetDefaultPosters = async () => {
    if (await savePosters(BANNER_POSTERS, 'Default homepage posters saved.')) {
      setPosterDraft(null);
    }
  };

  const banner = draft || auth.homeBanner;
  const activePosterCount = orderedPosters.filter((p) => p.active !== false).length;

  return (
    <div>
      <div className="mb-4">
        <span className="admin-eyebrow">Website content studio</span>
        <h2 className="fw-bold text-ngo-primary mb-1">Banner Posters, Hero &amp; Cards Management</h2>
        <p className="text-muted mb-0">
          Add or modify rotating homepage posters, edit descriptions and actions, and update website cards. Changes are stored in Supabase and shared across devices.
        </p>
      </div>

      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="d-flex flex-wrap gap-2 mb-4">
        <button
          type="button"
          className={`btn ${active === 'posters' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
          onClick={() => switchTab('posters')}
        >
          Banner posters ({activePosterCount} active)
        </button>
        <button
          type="button"
          className={`btn ${active === 'banner' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
          onClick={() => switchTab('banner')}
        >
          Homepage hero text
        </button>
        {SECTIONS.map((item) => (
          <button
            type="button"
            key={item.key}
            className={`btn ${active === item.key ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
            onClick={() => switchTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {active === 'posters' && (
        <div>
          <div className="card ngo-card p-3 p-md-4 mb-4">
            <div className="row g-3 align-items-end justify-content-between">
              <div className="col-lg-7">
                <form className="row g-2 align-items-end" onSubmit={saveRotationSettings}>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold mb-1">Change every (seconds)</label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      className="form-control"
                      value={rotationSeconds}
                      onChange={(e) => setRotationSeconds(e.target.value)}
                    />
                  </div>
                  <div className="col-sm-4">
                    <div className="form-check mb-2">
                      <input
                        id="autoRotateCheck"
                        type="checkbox"
                        className="form-check-input"
                        checked={autoRotate}
                        onChange={(e) => setAutoRotate(e.target.checked)}
                      />
                      <label htmlFor="autoRotateCheck" className="form-check-label small fw-semibold">
                        Auto-rotate posters
                      </label>
                    </div>
                  </div>
                  <div className="col-sm-4">
                    <button type="submit" className="btn btn-ngo-teal w-100" disabled={saving}>Apply timing</button>
                  </div>
                </form>
              </div>
              <div className="col-lg-5 d-flex flex-wrap justify-content-lg-end gap-2">
                <button
                  type="button"
                  className="btn btn-ngo-primary"
                  onClick={() => setPosterDraft({ ...EMPTY_POSTER })}
                >
                  + Add new poster
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={resetDefaultPosters}
                >
                  Reset defaults
                </button>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-7">
              <div className="row g-3">
                {orderedPosters.map((poster, index) => (
                  <div className="col-md-6" key={poster.id}>
                    <div className={`card ngo-card overflow-hidden h-100 ${poster.active === false ? 'opacity-75' : ''}`}>
                      <div className="position-relative">
                        <img
                          src={poster.imageUrl || '/images/thisaigal/thisaigal_community_outreach2.jpeg'}
                          alt={poster.title}
                          className="admin-photo-preview"
                        />
                        <span className="badge bg-dark position-absolute top-0 start-0 m-2">
                          #{index + 1}
                        </span>
                        <span className={`badge position-absolute top-0 end-0 m-2 ${poster.active === false ? 'bg-secondary' : 'bg-success'}`}>
                          {poster.active === false ? 'Paused' : 'Active'}
                        </span>
                      </div>
                      <div className="p-3 d-flex flex-column flex-grow-1">
                        <div className="section-eyebrow mb-1">{poster.eyebrow}</div>
                        <h5 className="fw-bold mb-1 text-ngo-primary">{poster.title}</h5>
                        <p className="small text-muted mb-2 flex-grow-1">{poster.description}</p>
                        {poster.location && <div className="small text-muted mb-1">⌖ {poster.location}</div>}
                        <div className="small text-ngo-secondary fw-semibold mb-3">
                          CTA: {poster.ctaText} → <code>{poster.ctaLink}</code>
                        </div>
                        <div className="d-flex flex-wrap gap-1 mt-auto">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => setPosterDraft({ ...poster })}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => togglePosterActive(poster.id)}
                          >
                            {poster.active === false ? 'Activate' : 'Pause'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            disabled={index === 0}
                            aria-label="Move poster up"
                            onClick={() => movePoster(index, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            disabled={index === orderedPosters.length - 1}
                            aria-label="Move poster down"
                            onClick={() => movePoster(index, 1)}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => duplicatePoster(poster)}
                          >
                            Clone
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => deletePoster(poster.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {orderedPosters.length === 0 && (
                <div className="card ngo-card p-4 text-muted">
                  No banner posters configured yet. Click “+ Add new poster” or “Reset defaults”.
                </div>
              )}
            </div>

            <div className="col-lg-5">
              {posterDraft ? (
                <form className="card ngo-card p-4 sticky-top" style={{ top: 20 }} onSubmit={savePoster}>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h4 className="fw-bold text-ngo-primary mb-0">
                      {posterDraft.id ? 'Modify Banner Poster' : 'Add New Banner Poster'}
                    </h4>
                    <button type="button" className="btn-close" aria-label="Close editor" onClick={() => setPosterDraft(null)} />
                  </div>

                  <div className="row g-2">
                    <div className="col-sm-6">
                      <Field
                        label="Eyebrow label"
                        value={posterDraft.eyebrow || ''}
                        onChange={(e) => setPosterDraft({ ...posterDraft, eyebrow: e.target.value })}
                        placeholder="Featured Initiative"
                      />
                    </div>
                    <div className="col-sm-6">
                      <Field
                        label="Location"
                        value={posterDraft.location || ''}
                        onChange={(e) => setPosterDraft({ ...posterDraft, location: e.target.value })}
                        placeholder="Villuppuram, Tamil Nadu"
                      />
                    </div>
                  </div>

                  <Field
                    label="Poster title"
                    required
                    value={posterDraft.title || ''}
                    onChange={(e) => setPosterDraft({ ...posterDraft, title: e.target.value })}
                    placeholder="Enter initiative headline"
                  />

                  <label className="form-label small fw-semibold mb-2 w-100">
                    Description
                    <textarea
                      className="form-control mt-1"
                      rows="3"
                      required
                      value={posterDraft.description || ''}
                      onChange={(e) => setPosterDraft({ ...posterDraft, description: e.target.value })}
                      placeholder="Describe the initiative, beneficiaries, and impact..."
                    />
                  </label>

                  <Field
                    label="Urgent / Highlight note"
                    value={posterDraft.urgentNote || ''}
                    onChange={(e) => setPosterDraft({ ...posterDraft, urgentNote: e.target.value })}
                    placeholder="Help close the remaining goal"
                  />

                  <div className="row g-2">
                    <div className="col-sm-6">
                      <Field
                        label="Button text"
                        value={posterDraft.ctaText || ''}
                        onChange={(e) => setPosterDraft({ ...posterDraft, ctaText: e.target.value })}
                        placeholder="Support Campaign"
                      />
                    </div>
                    <div className="col-sm-6">
                      <Field
                        label="Button link"
                        value={posterDraft.ctaLink || ''}
                        onChange={(e) => setPosterDraft({ ...posterDraft, ctaLink: e.target.value })}
                        placeholder="/donate"
                      />
                    </div>
                  </div>

                  <label className="form-label small fw-semibold mb-2 w-100">
                    Quick destination preset
                    <select
                      className="form-select form-select-sm mt-1"
                      value={CTA_LINK_PRESETS.some((p) => p.value === posterDraft.ctaLink) ? posterDraft.ctaLink : ''}
                      onChange={(e) => { if (e.target.value) setPosterDraft({ ...posterDraft, ctaLink: e.target.value }); }}
                    >
                      <option value="">Choose a destination page...</option>
                      {CTA_LINK_PRESETS.map((preset) => (
                        <option key={preset.value} value={preset.value}>{preset.label}</option>
                      ))}
                    </select>
                  </label>

                  <ImageField
                    label="Poster image URL or upload"
                    value={posterDraft.imageUrl}
                    onChange={(url) => setPosterDraft({ ...posterDraft, imageUrl: url })}
                    onError={setError}
                  />

                  <div className="form-check my-2">
                    <input
                      id="posterActiveCheck"
                      type="checkbox"
                      className="form-check-input"
                      checked={posterDraft.active !== false}
                      onChange={(e) => setPosterDraft({ ...posterDraft, active: e.target.checked })}
                    />
                    <label htmlFor="posterActiveCheck" className="form-check-label small fw-semibold">
                      Show this poster in the 3-second homepage banner
                    </label>
                  </div>

                  <div className="border rounded-4 overflow-hidden bg-white my-3 shadow-sm">
                    <div className="small text-muted px-3 py-1 bg-light border-bottom fw-semibold">Live poster preview</div>
                    <img
                      src={posterDraft.imageUrl || '/images/thisaigal/thisaigal_community_outreach2.jpeg'}
                      alt="Poster preview"
                      className="w-100"
                      style={{ height: 135, objectFit: 'cover' }}
                    />
                    <div className="p-3">
                      <div className="section-eyebrow mb-1">{posterDraft.eyebrow || 'Featured Initiative'}</div>
                      <div className="fw-bold text-ngo-primary">{posterDraft.title || 'Poster title preview'}</div>
                      <div className="small text-muted">{posterDraft.description || 'Poster description preview...'}</div>
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={saving}>
                      {posterDraft.id ? 'Save poster changes' : 'Publish poster'}
                    </button>
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setPosterDraft(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="card ngo-card p-4 text-muted">
                  Select <strong>Edit</strong> on any poster to modify its title, description, image, link, or visibility—or click <strong>+ Add new poster</strong> to create a new slide for the 3-second homepage carousel.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {active === 'banner' && (
        <div className="card ngo-card p-4">
          <h4 className="fw-bold text-ngo-primary">Homepage hero headline &amp; description</h4>
          <p className="text-muted small">This information is displayed on the left side of the large hero banner at the top of the homepage.</p>
          <form onSubmit={saveBanner}>
            <div className="row g-3">
              <div className="col-md-6">
                <Field
                  label="Eyebrow"
                  value={banner.eyebrow || ''}
                  onChange={(e) => setDraft({ ...banner, eyebrow: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <ImageField
                  label="Fallback banner image URL"
                  value={banner.imageUrl || ''}
                  onChange={(url) => setDraft({ ...banner, imageUrl: url })}
                  onError={setError}
                />
              </div>
              <div className="col-12">
                <Field
                  label="Headline"
                  value={banner.headline || ''}
                  onChange={(e) => setDraft({ ...banner, headline: e.target.value })}
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold w-100">
                  Description
                  <textarea
                    className="form-control mt-1"
                    rows="3"
                    value={banner.description || ''}
                    onChange={(e) => setDraft({ ...banner, description: e.target.value })}
                  />
                </label>
              </div>
            </div>
            <img
              src={banner.imageUrl}
              alt="Banner preview"
              className="img-fluid rounded mt-2 mb-3"
              style={{ maxHeight: 180, width: '100%', objectFit: 'cover' }}
            />
            <button type="submit" className="btn btn-ngo-primary" disabled={saving}>Save banner</button>
          </form>
        </div>
      )}

      {section && (
        <div className="row g-4">
          <div className="col-lg-7">
            <div className="row g-3">
              {items.map((item) => (
                <div className="col-md-6" key={item.id}>
                  <div className="card ngo-card overflow-hidden h-100">
                    <img src={item[section.imageKey]} alt={item[section.nameKey]} className="admin-photo-preview" />
                    <div className="p-3">
                      <h5 className="fw-bold mb-2">{item[section.nameKey]}</h5>
                      <p className="small text-muted mb-3">{item[section.descriptionKey]}</p>
                      <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setDraft({ ...item })}>
                        Edit content
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-lg-5">
            {draft ? (
              <form className="card ngo-card p-4 sticky-top" style={{ top: 20 }} onSubmit={saveItem}>
                <h4 className="fw-bold text-ngo-primary mb-3">Edit {section.label}</h4>
                <Field
                  label="Title"
                  value={draft[section.nameKey] || ''}
                  onChange={(e) => setDraft({ ...draft, [section.nameKey]: e.target.value })}
                />
                <ImageField
                  label="Image URL or upload"
                  value={draft[section.imageKey] || ''}
                  onChange={(url) => setDraft({ ...draft, [section.imageKey]: url })}
                  onError={setError}
                />
                <label className="form-label small fw-semibold w-100">
                  Description
                  <textarea
                    className="form-control mt-1"
                    rows="5"
                    value={draft[section.descriptionKey] || ''}
                    onChange={(e) => setDraft({ ...draft, [section.descriptionKey]: e.target.value })}
                  />
                </label>
                <div className="d-flex gap-2 mt-2">
                  <button type="submit" className="btn btn-ngo-primary" disabled={saving}>Save changes</button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setDraft(null)}>Cancel</button>
                </div>
              </form>
            ) : (
              <div className="card ngo-card p-4 text-muted">
                Select a card to edit its title, description, and image.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
