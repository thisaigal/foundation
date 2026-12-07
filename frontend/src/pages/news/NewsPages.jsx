import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NewsCard from '../../components/cards/NewsCard';

export function NewsList() {
  const { news } = useAuth();
  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold">News, Events &amp; Press Releases</h1>
          <p className="text-white-50 mb-0">Updates from field programmes, Yuva Samvad, and community drives.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row g-4">
          {news.map((item) => (
            <div key={item.id} className="col-md-4">
              <NewsCard item={item} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NewsDetails() {
  const { slug } = useParams();
  const { news } = useAuth();
  const article = news.find((n) => n.slug === slug);

  if (!article) {
    return (
      <div className="container py-5 text-center">
        <h2>Article Not Found</h2>
        <Link to="/news" className="btn btn-ngo-primary mt-2">Back to News</Link>
      </div>
    );
  }

  return (
    <div className="container py-5" style={{ maxWidth: '820px' }}>
      <Link to="/news" className="small text-decoration-none">&larr; Back to News</Link>
      <div className="text-ngo-secondary fw-semibold small mt-3">{article.category} · {article.date}</div>
      <h1 className="fw-bold text-ngo-primary mt-1 mb-3">{article.title}</h1>
      <img src={article.imageUrl} alt={article.title} className="img-fluid rounded-4 mb-4 w-100" style={{ maxHeight: '400px', objectFit: 'cover' }} />
      <p className="lead">{article.summary}</p>
      <p className="text-muted">{article.content}</p>
    </div>
  );
}
