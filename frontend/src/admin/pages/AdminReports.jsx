import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';
import { supabaseDataService } from '../../services/supabaseDataService';
import {
  downloadAdminReportWorkbook,
  downloadPaymentsExcelWorkbook,
  downloadSignupsExcelWorkbook
} from '../../utils/adminReportWorkbook';

const formatDate = (value) => (value ? new Date(value).toLocaleString('en-IN') : '—');
const formatAmount = (value) => `₹${Number(value || 0).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})}`;

export default function AdminReports() {
  const { user: currentUser, setDonations } = useAuth();
  const [report, setReport] = useState({ signups: [], payments: [] });
  const [source, setSource] = useState('');
  const [loading, setLoading] = useState(true);
  const [deletingKey, setDeletingKey] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const hasBackendUrl = Boolean((import.meta.env.VITE_API_BASE_URL || '').trim()) || import.meta.env.DEV;
      if (hasBackendUrl) {
        try {
          const data = await adminService.getReportRecords();
          if (data && typeof data === 'object' && Array.isArray(data.signups) && Array.isArray(data.payments)) {
            setReport({
              signups: data.signups,
              payments: data.payments
            });
            setSource('backend');
            return;
          }
        } catch {
          // Fall back to direct Supabase queries when backend report endpoints are absent
        }
      }

      if (supabaseDataService.isEnabled()) {
        const data = await supabaseDataService.fetchReportRecords();
        if (data) {
          setReport({
            signups: Array.isArray(data.signups) ? data.signups : [],
            payments: Array.isArray(data.payments) ? data.payments : []
          });
          setSource('supabase');
          return;
        }
      }

      throw new Error('Unable to load report records from either Backend API or Supabase.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load admin reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const verifiedPayments = report.payments.filter((p) => (p.donationStatus || p.status) === 'SUCCESS');
  const pendingPayments = report.payments.filter((p) => (p.donationStatus || p.status) !== 'SUCCESS');
  const totalVerified = verifiedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalPending = pendingPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const handleDeletePayment = async (payment) => {
    const id = payment.donationId;
    if (!id || !window.confirm(`Delete ${payment.donationStatus} payment #${id} (${payment.donorName} · ${formatAmount(payment.amount)})?`)) return;
    setError('');
    setMessage('');
    setDeletingKey(`pay-${id}`);
    try {
      await adminService.deleteDonation(id);
      setReport((prev) => ({
        ...prev,
        payments: prev.payments.filter((p) => String(p.donationId) !== String(id))
      }));
      setDonations?.((prev) => prev.filter((d) => String(d.id) !== String(id)));
      setMessage(`Deleted payment & donation record #${id}.`);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not delete payment record.');
    } finally {
      setDeletingKey('');
    }
  };

  const handleDeleteUser = async (signup) => {
    if (!signup?.id || String(signup.id) === String(currentUser?.id)) return;
    if (!window.confirm(`Delete account ${signup.email} (${signup.role})?`)) return;
    setError('');
    setMessage('');
    setDeletingKey(`usr-${signup.id}`);
    try {
      await adminService.deleteUser(signup.id);
      setReport((prev) => ({
        ...prev,
        signups: prev.signups.filter((u) => String(u.id) !== String(signup.id))
      }));
      setMessage(`Deleted account ${signup.email}.`);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not delete user account.');
    } finally {
      setDeletingKey('');
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-3 mb-4">
        <div>
          <span className="admin-eyebrow">Super Admin · Private Records &amp; Exports</span>
          <h2 className="fw-bold text-ngo-primary mb-1">Payments, Signups &amp; Excel Reports</h2>
          <p className="text-muted mb-0">
            Download separate Excel workbooks for full payment details (amount, who paid, where, when) and staff/user accounts
            {source === 'supabase' ? ' (connected via Supabase)' : source === 'backend' ? ' (connected via Backend API)' : ''}.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-ngo-primary"
            onClick={() => downloadPaymentsExcelWorkbook(report.payments)}
            disabled={loading || Boolean(error)}
          >
            Download Payment Details Excel (.xlsx)
          </button>
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={() => downloadSignupsExcelWorkbook(report.signups)}
            disabled={loading || Boolean(error)}
          >
            Download Staff &amp; Users Excel (.xlsx)
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => downloadAdminReportWorkbook(report)}
            disabled={loading || Boolean(error)}
          >
            Combined Workbook (.xlsx)
          </button>
          <button
            type="button"
            className="btn btn-outline-dark"
            onClick={loadReport}
            disabled={loading}
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-lg-3">
          <div className="card ngo-card p-3 h-100">
            <div className="small text-muted">Total Verified Amount</div>
            <div className="h4 fw-bold text-success mb-0">{formatAmount(totalVerified)}</div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card ngo-card p-3 h-100">
            <div className="small text-muted">Verified Payments</div>
            <div className="h4 fw-bold text-ngo-primary mb-0">{verifiedPayments.length}</div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card ngo-card p-3 h-100">
            <div className="small text-muted">Pending Amount</div>
            <div className="h4 fw-bold text-warning mb-0">{formatAmount(totalPending)}</div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card ngo-card p-3 h-100">
            <div className="small text-muted">Registered Users &amp; Staff</div>
            <div className="h4 fw-bold text-ngo-secondary mb-0">{report.signups.length}</div>
          </div>
        </div>
      </div>

      <div className="alert alert-info py-2 small">
        Excel workbooks contain personal donor &amp; staff contact details. Store and share exported files securely.
      </div>
      {message && <div className="alert alert-success py-2 small" role="status">{message}</div>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && <div className="text-muted py-3">Loading report records…</div>}

      {!loading && !error && (
        <>
          <section className="card ngo-card p-3 mb-4">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
              <h3 className="h5 fw-bold text-ngo-primary mb-0">Payment Details ({report.payments.length})</h3>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => downloadPaymentsExcelWorkbook(report.payments)}
              >
                Export Payments (.xlsx)
              </button>
            </div>
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th>Unique ID</th>
                    <th>Who Paid</th>
                    <th>Contact</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Where (Cause / Campaign / Programme)</th>
                    <th>Order / Payment ID</th>
                    <th>Created</th>
                    <th>Verified</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {report.payments.map((payment) => (
                    <tr key={payment.transactionId || payment.donationId}>
                      <td><code className="small">{payment.donorUniqueId || '—'}</code></td>
                      <td>
                        <div className="fw-semibold">{payment.donorName || '—'}</div>
                        <div className="small text-muted">{payment.anonymousPublic ? 'Anonymous Public' : 'Named'}</div>
                      </td>
                      <td>
                        <div>{payment.donorEmail || '—'}</div>
                        <div className="small text-muted">{payment.donorPhone || '—'}</div>
                      </td>
                      <td className="text-nowrap fw-semibold">{formatAmount(payment.amount)}</td>
                      <td>
                        <div>{payment.donationStatus || '—'}</div>
                        <div className="small text-muted">{payment.transactionStatus || '—'}</div>
                      </td>
                      <td>
                        {[payment.purpose, payment.campaign, payment.programme].filter(Boolean).join(' · ') || 'General'}
                      </td>
                      <td className="small">
                        <div>{payment.gatewayOrderId || '—'}</div>
                        <div className="text-muted">{payment.gatewayPaymentId || '—'}</div>
                      </td>
                      <td className="text-nowrap">{formatDate(payment.createdAt)}</td>
                      <td className="text-nowrap">{formatDate(payment.verifiedAt)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          disabled={deletingKey === `pay-${payment.donationId}`}
                          onClick={() => handleDeletePayment(payment)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!report.payments.length && (
                    <tr><td colSpan="10" className="text-center text-muted py-3">No transaction records found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card ngo-card p-3">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
              <h3 className="h5 fw-bold text-ngo-primary mb-0">Users &amp; Staff Accounts ({report.signups.length})</h3>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => downloadSignupsExcelWorkbook(report.signups)}
              >
                Export Users &amp; Staff (.xlsx)
              </button>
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
                    <th>Actions</th>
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
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          disabled={deletingKey === `usr-${signup.id}` || String(signup.id) === String(currentUser?.id)}
                          onClick={() => handleDeleteUser(signup)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!report.signups.length && (
                    <tr><td colSpan="8" className="text-center text-muted py-3">No signup records found.</td></tr>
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
