import React from 'react';
import { useAuth } from '../../context/AuthContext';

const GALLERY_PHOTOS = [
  { title: 'Children Stationery & Notebook Drive', src: '/images/thisaigal/thisaigal_children_kits.jpeg' },
  { title: 'Campaign Against Gender-Based Violence', src: '/images/thisaigal/thisaigal_women_rights_campaign.jpeg' },
  { title: 'Yuva Samvad G20 Youth Forum', src: '/images/thisaigal/thisaigal_yuva_samvad.jpeg' },
  { title: 'TANUVAS Skill & FPO Seminar', src: '/images/thisaigal/thisaigal_tanuvas_seminar.jpeg' },
  { title: 'Child Welfare & Community Care', src: '/images/thisaigal/thisaigal_child_welfare.jpeg' },
  { title: 'Environmental Conservation Drive', src: '/images/nature/forest-background.jpg' }
];

export function Gallery() {
  const { childrenPhotos } = useAuth();
  const photos = [...childrenPhotos, ...GALLERY_PHOTOS.filter((photo) => !childrenPhotos.some((managed) => managed.src === photo.src))];
  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold">Photo Gallery</h1>
          <p className="text-white-50 mb-0">Authentic moments from field programmes and community events.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row g-4">
          {photos.map((p) => (
            <div key={p.title} className="col-md-4">
              <div className="card ngo-card overflow-hidden">
                <img src={p.src} alt={p.title} style={{ height: '220px', objectFit: 'cover' }} />
                <div className="p-3 small fw-semibold text-ngo-primary">{p.title}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Videos() {
  return (
    <div className="container py-5">
      <h1 className="fw-bold text-ngo-primary mb-3">Video Gallery &amp; Publications</h1>
      <p className="text-muted">Field documentaries and annual brochure highlights.</p>
      <div className="card ngo-card p-4">
        <p className="mb-0 text-muted">Video embeds can be managed from the Admin Gallery Management module.</p>
      </div>
    </div>
  );
}
