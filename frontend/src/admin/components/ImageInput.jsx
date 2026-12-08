import React, { useState } from 'react';
import { POSTER_IMAGE_OPTIONS } from '../../data/platformData';
import { supabaseDataService } from '../../services/supabaseDataService';

export default function ImageInput({
  label = 'Image URL or Upload',
  value = '',
  onChange,
  onError,
  previewHeight = 120
}) {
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
      <label className="form-label small fw-semibold mb-1 w-100">
        {label}
        <input
          type="text"
          className="form-control mt-1"
          placeholder="/images/... or https://..."
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      <div className="row g-2 align-items-center mb-1">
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
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              disabled={uploading}
              onChange={handleFileUpload}
            />
          </label>
        </div>
      </div>
      {value && (
        <img
          src={value}
          alt="Preview"
          className="img-fluid rounded border mt-1"
          style={{ width: '100%', height: previewHeight, objectFit: 'cover' }}
        />
      )}
    </div>
  );
}
