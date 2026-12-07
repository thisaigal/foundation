import React from 'react';

export default function Loader({ text = 'Loading...' }) {
  return (
    <div className="d-flex align-items-center justify-content-center py-5 gap-2 text-muted">
      <div className="spinner-border spinner-border-sm text-ngo-primary" role="status" />
      <span>{text}</span>
    </div>
  );
}
