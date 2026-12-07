import React from 'react';
import { Link } from 'react-router-dom';

export default function NewsCard({ item }) {
  return (
    <div className="card ngo-card h-100 overflow-hidden">
      <img
        src={item.imageUrl || '/images/volunteering/volunteers-helping.jpg'}
        alt={item.title}
        style={{ height: '180px', objectFit: 'cover' }}
      />
      <div className="card-body d-flex flex-column">
        <span className="badge bg-light text-ngo-secondary border align-self-start mb-2">{item.category}</span>
        <div className="small text-ngo-secondary fw-semibold mb-1">{item.category} · {item.date}</div>
        <h5 className="card-title fw-bold">{item.title}</h5>
        <p className="card-text small text-muted flex-grow-1">{item.summary}</p>
        <Link to={`/news/${item.slug}`} className="btn btn-link px-0 text-ngo-primary fw-semibold align-self-start">
          Read Article &rarr;
        </Link>
      </div>
    </div>
  );
}
