import React from 'react';

export default function StatCard({ label, value }) {
  return (
    <div className="card ngo-card p-3 h-100">
      <div className="small text-muted fw-semibold">{label}</div>
      <div className="fs-4 fw-bold text-ngo-primary mt-1">{value}</div>
    </div>
  );
}
