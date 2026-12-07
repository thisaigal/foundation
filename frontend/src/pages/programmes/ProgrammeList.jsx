import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import ProgrammeCard from '../../components/cards/ProgrammeCard';
import SearchBar from '../../components/common/SearchBar';

export default function ProgrammeList() {
  const { programmes } = useAuth();
  const [query, setQuery] = useState('');

  const filtered = programmes.filter((p) =>
    `${p.title} ${p.shortDescription}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold mb-2">Our Work — 12 Humanitarian Programmes</h1>
          <p className="text-white-50 mb-0">Explore our thematic programmes across protection, education, health, livelihoods, and climate action.</p>
        </div>
      </div>
      <div className="container py-5">
        <div className="row mb-4">
          <div className="col-md-5">
            <SearchBar value={query} onChange={setQuery} placeholder="Search programmes..." />
          </div>
        </div>
        <div className="row g-4">
          {filtered.map((p) => (
            <div key={p.id} className="col-md-6 col-lg-4">
              <ProgrammeCard programme={p} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
