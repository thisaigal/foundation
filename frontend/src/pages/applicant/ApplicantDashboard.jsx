import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';

export default function ApplicantDashboard() {
  const { user, assistanceRequests } = useAuth();

  const myRequests = assistanceRequests.filter((req) => (
    req.applicantUserId === user?.id
    || (req.email && user?.email && req.email.toLowerCase() === user.email.toLowerCase())
  ));

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-3 mb-4">
        <div>
          <span className="section-eyebrow">Assistance Applicant Portal</span>
          <h1 className="fw-bold text-ngo-primary mb-1">Welcome, {user?.fullName}</h1>
          <p className="text-muted mb-2">Track the verification and support progress of your submitted assistance requests.</p>
          {user?.uniqueId && (
            <div className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-3 bg-light border small">
              <span className="text-muted">Unique Applicant ID:</span>
              <code className="fw-bold text-ngo-primary fs-6">{user.uniqueId}</code>
            </div>
          )}
        </div>
        <div className="d-flex gap-2">
          <Link to="/track-request" className="btn btn-outline-primary">Check by Reference</Link>
          <Link to="/request-assistance" className="btn btn-ngo-primary">+ New Request</Link>
        </div>
      </div>

      {myRequests.length === 0 ? (
        <div className="card ngo-card p-5 text-center">
          <h4 className="fw-bold text-ngo-primary">No Linked Assistance Requests Yet</h4>
          <p className="text-muted small mb-3">
            Submit a new assistance request or use Check by Reference to look up an earlier submission.
          </p>
          <div>
            <Link to="/request-assistance" className="btn btn-ngo-primary">Submit Assistance Request</Link>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {myRequests.map((req) => (
            <div className="col-lg-6" key={req.id}>
              <div className="card ngo-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="small text-muted">Reference: <code>{req.referenceNumber || req.id}</code></div>
                    <h5 className="fw-bold text-ngo-primary mb-0">{req.category}</h5>
                  </div>
                  <StatusBadge status={req.status} />
                </div>
                <p className="small text-muted mb-2">{req.situation}</p>
                <div className="small text-muted mb-3">
                  <div><strong>District:</strong> {req.district} · <strong>Submitted:</strong> {req.submittedAt}</div>
                  {req.verificationCode && <div><strong>Verification Code:</strong> <code>{req.verificationCode}</code></div>}
                </div>
                <div className="border-top pt-2">
                  <div className="small fw-semibold text-ngo-primary mb-1">Status Updates</div>
                  {(req.updates || ['Pending trust review.']).map((u, idx) => (
                    <div className="update-item" key={idx}>{u}</div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
