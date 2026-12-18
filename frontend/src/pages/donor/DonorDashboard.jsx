import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export default function DonorDashboard() {
  const { user, donations, contributions, requests, refreshMyDonations } = useAuth();
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (user?.email) {
      refreshMyDonations?.(user.email).catch(() => {});
    }
  }, [user?.email]);

  const myDonations = donations.filter((d) => (
    d.donorUserId === user?.id
    || (d.donorUniqueId && user?.uniqueId && d.donorUniqueId === user.uniqueId)
    || (d.donorEmail && user?.email && d.donorEmail.toLowerCase() === user.email.toLowerCase())
  ));
  const verifiedDonations = myDonations.filter((d) => d.status === 'SUCCESS');
  const totalGiven = verifiedDonations.reduce((sum, d) => sum + Number(d.amount || 0), 0);

  const myContributions = contributions.filter((c) => (
    c.email && user?.email && c.email.toLowerCase() === user.email.toLowerCase()
  ));

  const copyUniqueId = () => {
    if (!user?.uniqueId || !navigator.clipboard) return;
    navigator.clipboard.writeText(user.uniqueId).then(() => {
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    }).catch(() => {});
  };

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-3 mb-4">
        <div>
          <span className="section-eyebrow">Donor Portal</span>
          <h1 className="fw-bold text-ngo-primary mb-1">Welcome, {user?.fullName}</h1>
          <p className="text-muted mb-2">View your verified donation history, 80G receipts, and supported community requests.</p>
          {user?.uniqueId && (
            <div className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-3 bg-light border small">
              <span className="text-muted">Unique Donor ID:</span>
              <code className="fw-bold text-ngo-primary fs-6">{user.uniqueId}</code>
              <button type="button" className="btn btn-outline-primary btn-sm py-0 px-2" onClick={copyUniqueId}>
                {copiedId ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
        <Link to="/donate" className="btn btn-ngo-primary">+ Make a New Donation</Link>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-lg-3">
          <div className="card ngo-card p-3 h-100">
            <div className="small text-muted">Total Verified Giving</div>
            <div className="h3 fw-bold text-ngo-primary mb-0">{money(totalGiven)}</div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card ngo-card p-3 h-100">
            <div className="small text-muted">Verified Receipts</div>
            <div className="h3 fw-bold text-success mb-0">{verifiedDonations.length}</div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card ngo-card p-3 h-100">
            <div className="small text-muted">Pending Verification</div>
            <div className="h3 fw-bold text-warning mb-0">{myDonations.filter((d) => d.status !== 'SUCCESS').length}</div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card ngo-card p-3 h-100">
            <div className="small text-muted">Supported Help Requests</div>
            <div className="h3 fw-bold text-ngo-secondary mb-0">{myContributions.length}</div>
          </div>
        </div>
      </div>

      {selectedReceipt && (
        <div className="card ngo-card p-4 mb-4 border-success">
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div>
              <span className="section-eyebrow">Section 80G Tax Acknowledgement</span>
              <h4 className="fw-bold text-ngo-primary mb-0">Official Receipt · {selectedReceipt.receiptNumber || selectedReceipt.id}</h4>
            </div>
            <button type="button" className="btn-close" aria-label="Close receipt" onClick={() => setSelectedReceipt(null)} />
          </div>
          <div className="row g-2 small mb-3">
            <div className="col-md-4"><strong>Unique Donor ID:</strong> <code>{selectedReceipt.donorUniqueId || user?.uniqueId || '—'}</code></div>
            <div className="col-md-4"><strong>Donor:</strong> {selectedReceipt.donorName}</div>
            <div className="col-md-4"><strong>Email:</strong> {selectedReceipt.donorEmail}</div>
            <div className="col-md-4"><strong>Phone:</strong> {selectedReceipt.donorPhone || user?.phone || '—'}</div>
            <div className="col-md-4"><strong>Public Visibility:</strong> {selectedReceipt.anonymousPublic ? 'Anonymous' : 'Named'}</div>
            <div className="col-md-4"><strong>Amount Verified:</strong> {money(selectedReceipt.amount)}</div>
            <div className="col-md-4"><strong>Gateway Order:</strong> {selectedReceipt.gatewayOrderId || '—'}</div>
            <div className="col-md-4"><strong>Gateway Payment ID:</strong> {selectedReceipt.gatewayPaymentId || '—'}</div>
          </div>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-ngo-primary btn-sm" onClick={() => window.print()}>Print Receipt</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setSelectedReceipt(null)}>Close</button>
          </div>
        </div>
      )}

      <div className="card ngo-card p-4 mb-4">
        <h4 className="fw-bold text-ngo-primary mb-3">Donation History &amp; Receipts</h4>
        {myDonations.length === 0 ? (
          <div className="text-muted small">
            No donations linked to your account yet. <Link to="/donate">Support an initiative</Link> to see your verified receipts here.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reference</th>
                  <th>Purpose</th>
                  <th>Visibility</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {myDonations.map((d) => (
                  <tr key={d.id}>
                    <td>{d.createdAt || '—'}</td>
                    <td><code>{d.id}</code></td>
                    <td>{d.purpose || 'General Humanitarian Support'}</td>
                    <td>{d.anonymousPublic ? 'Anonymous Public' : 'Named'}</td>
                    <td className="fw-semibold">{money(d.amount)}</td>
                    <td>
                      <span className={`badge ${d.status === 'SUCCESS' ? 'bg-success' : 'bg-warning text-dark'}`}>
                        {d.status}
                      </span>
                    </td>
                    <td>
                      {d.status === 'SUCCESS' ? (
                        <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setSelectedReceipt(d)}>
                          View Receipt
                        </button>
                      ) : (
                        <span className="small text-muted">Awaiting gateway</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card ngo-card p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h4 className="fw-bold text-ngo-primary mb-0">Supported Help Requests</h4>
          <Link to="/help-requests" className="btn btn-outline-primary btn-sm">Browse Requests</Link>
        </div>
        {myContributions.length === 0 ? (
          <p className="text-muted small mb-0">You have not submitted a direct help-request pledge yet.</p>
        ) : (
          <div className="row g-3">
            {myContributions.map((item) => {
              const linked = requests.find((r) => r.id === item.requestId);
              return (
                <div className="col-md-6" key={item.id}>
                  <div className="p-3 rounded border bg-light">
                    <div className="fw-bold text-ngo-primary">{linked?.title || `Request ${item.requestId}`}</div>
                    <div className="small text-muted">{item.type} · {item.amount ? money(item.amount) : 'In-kind / Coordinator review'}</div>
                    <div className="small mt-1">Status: <strong>{item.status}</strong> · {item.createdAt}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
