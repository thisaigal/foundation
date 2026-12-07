import React from 'react';

const LABELS = {
  PENDING_VERIFICATION: 'Pending verification', UNDER_REVIEW: 'Under review', VERIFIED: 'Verified', PUBLISHED: 'Published',
  ASSISTANCE_IN_PROGRESS: 'Assistance in progress', PARTIALLY_FULFILLED: 'Partially fulfilled', COMPLETED: 'Completed', REJECTED: 'Rejected'
};

export default function StatusBadge({ status }) {
  return <span className={`status-badge status-${String(status).toLowerCase()}`}><span aria-hidden="true" className="status-dot" />{LABELS[status] || status}</span>;
}
