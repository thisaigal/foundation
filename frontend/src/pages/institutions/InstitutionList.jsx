import React from 'react';
import { useAuth } from '../../context/AuthContext';
import InstitutionCard from '../../components/cards/InstitutionCard';

export default function InstitutionList() {
  const { institutions } = useAuth();
  return (
    <div>
      <div className="bg-ngo-primary text-white py-5">
        <div className="container">
          <h1 className="fw-bold mb-2">Our Specialised Institutions</h1>
          <p className="text-white-50 mb-0">
            {institutions.length > 0
              ? institutions.map((i) => i.code || i.name).filter(Boolean).join(', ')
              : 'Our specialised community and development institutions.'}
          </p>
        </div>
      </div>
      <div className="container py-5">
        {institutions.length > 0 ? (
          <div className="row g-4">
            {institutions.map((inst) => (
              <div key={inst.id} className="col-md-6">
                <InstitutionCard institution={inst} />
              </div>
            ))}
          </div>
        ) : (
          <div className="card ngo-card p-4 text-center text-muted">
            No institutions are published yet. Add institutions from the Admin Console.
          </div>
        )}
      </div>
    </div>
  );
}
