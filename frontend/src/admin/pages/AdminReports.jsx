import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { supabaseDataService } from '../../services/supabaseDataService';
import { downloadAdminReportWorkbook } from '../../utils/adminReportWorkbook';

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');
const formatAmount = (value) => `₹${Number(value || 0).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})}`;

export default function AdminReports() {
  const [report, setReport] = useState({ signups: [], payments: [] });
  const [source, setSource] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadReport = async () => {
      const hasBackendUrl = Boolean((import.meta.env.VITE_API_BASE_URL || '').trim()) || import.meta.env.DEV;
      if (hasBackendUrl) {
        try {
          const data = await adminService.getReportRecords();
          if (active) {
            setReport({
              signups: Array.isArray(data.signups) ? data.signups : [],
              payments: Array.isArray(data.payments) ? data.payments : []
            });
            setSource('backend');
            return;
          }
        } catch {
          // Fall back to direct Supabase queries when Spring Boot API is not configured or offline
        }
      }

      if (supabaseDataService.isEnabled()) {
        const data = await supabaseDataService.fetchReportRecords();
        if (active && data) {
          setReport({
            signups: Array.isArray(data.signups) ? data.signups : [],
            payments: Array.isArray(data.payments) ? data.payments : []
          });
          setSource('supabase');
          return;
        }
      }

      throw new Error('Unable to load report records from either Backend API or Supabase.');
    };

    loadReport()
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || err.message || 'Unable to load admin reports.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const downloadReport = () => {
    downloadAdminReportWorkbook(report);
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-3 mb-4">
        <div>
          <span className="admin-eyebrow">Super Admin · Private records</span>
          <h2 className="fw-bold text-ngo-primary mb-1">Signups &amp; Payments</h2>
          <p className="text-muted mb-0">
            Registration and transaction records stored in the platform database
            {source === 'supabase' ? ' (connected via Supabase)' : source === 'backend' ? ' (connected via Backend API)' : ''}.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ngo-primary"
          onClick={downloadReport}
          disabled={loading || Boolean(error)}
        >
          Download Excel workbook
        </button>
      </div>

      <div className="alert alert-info py-2 small">
        The workbook contains personal contact details. Store and share it securely.
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && <div className="text-muted py-3">Loading report records…</div>}

      {!loading && !error && (
        <>
          <section className="card ngo-card p-3 mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 className="h5 fw-bold text-ngo-primary mb-0">Signups ({report.signups.length})</h3>
            </div>
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th>Member ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Signed up</th>
                  </tr>
                </thead>
                <tbody>
                  {report.signups.map((signup) => (
                    <tr key={signup.id}>
                      <td>{signup.memberId || '—'}</td>
                      <td>{signup.fullName || '—'}</td>
                      <td>{signup.email || '—'}</td>
                      <td>{signup.phone || '—'}</td>
                      <td>{signup.role || '—'}</td>
                      <td>{signup.active ? 'Active' : 'Inactive'}</td>
                      <td className="text-nowrap">{formatDate(signup.signedUpAt)}</td>
                    </tr>
                  ))}
                  {!report.signups.length && (
                    <tr><td colSpan="7" className="text-center text-muted py-3">No signup records found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card ngo-card p-3">
            <h3 className="h5 fw-bold text-ngo-primary mb-3">Payments ({report.payments.length})</h3>
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th>Donor</th>
                    <th>Email / phone</th>
                    <th>Amount</th>
                    <th>Donation</th>
                    <th>Transaction</th>
                    <th>Purpose / campaign / programme</th>
                    <th>Order / payment ID</th>
                    <th>Created</th>
                    <th>Verified</th>
                  </tr>
                </thead>
                <tbody>
                  {report.payments.map((payment) => (
                    <tr key={payment.transactionId}>
                      <td>{payment.donorName || '—'}</td>
                      <td>
                        <div>{payment.donorEmail || '—'}</div>
                        <div className="small text-muted">{payment.donorPhone || '—'}</div>
                      </td>
                      <td className="text-nowrap">{formatAmount(payment.amount)}</td>
                      <td>{payment.donationStatus || '—'}</td>
                      <td>{payment.transactionStatus || '—'}</td>
                      <td>
                        {[payment.purpose, payment.campaign, payment.programme].filter(Boolean).join(' · ') || 'General'}
                      </td>
                      <td className="small">
                        <div>{payment.gatewayOrderId || '—'}</div>
                        <div className="text-muted">{payment.gatewayPaymentId || '—'}</div>
                      </td>
                      <td className="text-nowrap">{formatDate(payment.createdAt)}</td>
                      <td className="text-nowrap">{formatDate(payment.verifiedAt)}</td>
                    </tr>
                  ))}
                  {!report.payments.length && (
                    <tr><td colSpan="9" className="text-center text-muted py-3">No transaction records found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
