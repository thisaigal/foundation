import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { sanitizeImageUrl } from '../../utils/security';

function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(2)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${value} B`;
}

export default function AdminStorage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [workingTarget, setWorkingTarget] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadUsage = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await adminService.getStorageUsage();
      setReport(data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to analyze Supabase storage.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsage();
  }, []);

  const runCleanup = async (target, confirmText, extra = {}, key = target) => {
    if (!window.confirm(confirmText)) return;
    setError('');
    setMessage('');
    setWorkingTarget(key);
    try {
      const res = await adminService.cleanupStorage(target, extra);
      if (res?.report) setReport(res.report);
      else await loadUsage();
      setMessage(res?.message || 'Storage cleanup completed.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Storage cleanup failed.');
    } finally {
      setWorkingTarget('');
    }
  };

  const dbUsedBytes = report?.database?.estimatedBytes || 0;
  const dbLimitBytes = report?.limits?.dbBytes || (500 * 1024 * 1024);
  const dbPercent = Math.min(100, Number(report?.database?.percentUsed || 0));

  const storageUsedBytes = report?.storage?.totalBytes || 0;
  const storageLimitBytes = report?.limits?.storageBytes || (1024 * 1024 * 1024);
  const storagePercent = Math.min(100, Number(report?.storage?.percentUsed || 0));

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-4">
        <div>
          <span className="admin-eyebrow">Supabase Free Plan Monitor</span>
          <h2 className="fw-bold text-ngo-primary mb-1">Database &amp; Storage Usage</h2>
          <p className="text-muted mb-0">
            Track Supabase Free Tier limits (500 MB PostgreSQL DB &amp; 1 GB Media Storage) and remove unneeded records or orphaned uploads.
          </p>
        </div>
        <button type="button" className="btn btn-outline-primary btn-sm" disabled={loading} onClick={loadUsage}>
          {loading ? 'Analyzing…' : 'Refresh Analysis'}
        </button>
      </div>

      {message && <div className="alert alert-success py-2 small" role="status">{message}</div>}
      {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
      {loading && !report && <div className="text-muted py-4">Scanning Supabase tables and media storage…</div>}

      {report && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-md-6">
              <div className="card ngo-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h5 className="fw-bold text-ngo-primary mb-0">PostgreSQL Database</h5>
                  <span className="badge bg-light text-dark border">Free Plan · 500 MB</span>
                </div>
                <div className="h4 fw-bold mb-1">
                  {formatBytes(dbUsedBytes)} <span className="small text-muted fw-normal">of {formatBytes(dbLimitBytes)} ({dbPercent}%)</span>
                </div>
                <div className="progress mb-2" style={{ height: '10px' }}>
                  <div
                    className={`progress-bar ${dbPercent > 80 ? 'bg-danger' : 'bg-success'}`}
                    style={{ width: `${Math.max(2, dbPercent)}%` }}
                  />
                </div>
                <div className="small text-muted">
                  Total stored records: <strong>{Number(report.database?.totalRows || 0).toLocaleString('en-IN')}</strong> across {report.database?.tables?.length || 0} tables.
                  Deleting rows in Users, Donations, Audit Logs, or Enquiries reduces database usage immediately.
                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="card ngo-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h5 className="fw-bold text-ngo-secondary mb-0">Media Bucket ({report.storage?.bucket})</h5>
                  <span className="badge bg-light text-dark border">Free Plan · 1 GB</span>
                </div>
                <div className="h4 fw-bold mb-1">
                  {formatBytes(storageUsedBytes)} <span className="small text-muted fw-normal">of {formatBytes(storageLimitBytes)} ({storagePercent}%)</span>
                </div>
                <div className="progress mb-2" style={{ height: '10px' }}>
                  <div
                    className={`progress-bar ${storagePercent > 80 ? 'bg-danger' : 'bg-info'}`}
                    style={{ width: `${Math.max(2, storagePercent)}%` }}
                  />
                </div>
                <div className="small text-muted">
                  <strong>{report.storage?.fileCount || 0}</strong> uploaded file(s) ·{' '}
                  <strong>{report.storage?.unusedFileCount || 0}</strong> unused ({formatBytes(report.storage?.unusedBytes || 0)}) ready to clean up.
                </div>
              </div>
            </div>
          </div>

          <div className="card ngo-card p-4 mb-4">
            <h5 className="fw-bold text-ngo-primary mb-2">Quick Storage Cleanup Actions</h5>
            <p className="small text-muted mb-3">
              Permanently remove unneeded records from Supabase DB or unused uploaded media files to keep your Free Plan fast and well within quota.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                disabled={Boolean(workingTarget)}
                onClick={() => runCleanup(
                  'PENDING_DONATIONS',
                  'Permanently delete all PENDING, FAILED, and CANCELLED donation attempts (and their transactions) from Supabase DB?'
                )}
              >
                {workingTarget === 'PENDING_DONATIONS' ? 'Cleaning…' : 'Clear Pending / Failed Donations'}
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                disabled={Boolean(workingTarget)}
                onClick={() => runCleanup(
                  'OLD_AUDIT_LOGS',
                  'Delete older audit log entries from Supabase DB (keeping only the latest 25)?'
                )}
              >
                {workingTarget === 'OLD_AUDIT_LOGS' ? 'Cleaning…' : 'Prune Old Audit Logs (Keep Latest 25)'}
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                disabled={Boolean(workingTarget)}
                onClick={() => runCleanup(
                  'READ_ENQUIRIES',
                  'Delete all already-read / resolved contact enquiries from Supabase DB?'
                )}
              >
                {workingTarget === 'READ_ENQUIRIES' ? 'Cleaning…' : 'Clear Read Contact Enquiries'}
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                disabled={Boolean(workingTarget) || !(report.storage?.unusedFileCount > 0)}
                onClick={() => runCleanup(
                  'UNREFERENCED_MEDIA',
                  `Permanently delete ${report.storage?.unusedFileCount || 0} unused uploaded file(s) from Supabase ngo-media storage?`
                )}
              >
                {workingTarget === 'UNREFERENCED_MEDIA'
                  ? 'Cleaning…'
                  : `Remove Unused Uploads (${report.storage?.unusedFileCount || 0})`}
              </button>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-6">
              <div className="card ngo-card p-3 h-100">
                <h5 className="fw-bold text-ngo-primary mb-3">Database Table Breakdown</h5>
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Module / Table</th>
                        <th className="text-end">Rows</th>
                        <th className="text-end">Est. Size</th>
                        <th className="text-end">Manage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(report.database?.tables || []).map((t) => (
                        <tr key={t.table}>
                          <td>
                            <div className="fw-semibold small">{t.label}</div>
                            <code className="small text-muted">{t.table}</code>
                          </td>
                          <td className="text-end fw-semibold">{t.rows}</td>
                          <td className="text-end small text-muted">{formatBytes(t.estimatedBytes)}</td>
                          <td className="text-end">
                            <Link to={t.adminPath} className="btn btn-outline-primary btn-sm">Open</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="card ngo-card p-3 h-100">
                <h5 className="fw-bold text-ngo-primary mb-3">Uploaded Media Files ({report.storage?.fileCount || 0})</h5>
                {(report.storage?.files || []).length === 0 ? (
                  <div className="text-muted small py-3">
                    No files have been uploaded to the <code>{report.storage?.bucket}</code> bucket yet.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>File</th>
                          <th className="text-end">Size</th>
                          <th>Status</th>
                          <th className="text-end">Delete</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.storage.files.map((file) => (
                          <tr key={file.path}>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                {file.publicUrl && String(file.mimeType).startsWith('image/') && (
                                  <img
                                    src={sanitizeImageUrl(file.publicUrl, '')}
                                    alt={file.name}
                                    loading="lazy"
                                    style={{ width: '34px', height: '34px', objectFit: 'cover', borderRadius: '6px' }}
                                  />
                                )}
                                <div className="small text-truncate" style={{ maxWidth: '180px' }} title={file.path}>
                                  {file.name}
                                </div>
                              </div>
                            </td>
                            <td className="text-end small text-nowrap">{formatBytes(file.sizeBytes)}</td>
                            <td>
                              <span className={`badge ${file.inUse ? 'bg-success' : 'bg-warning text-dark'}`}>
                                {file.inUse ? 'In Use' : 'Unused'}
                              </span>
                            </td>
                            <td className="text-end">
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                disabled={Boolean(workingTarget)}
                                onClick={() => runCleanup(
                                  'DELETE_MEDIA_FILE',
                                  `Permanently delete uploaded file "${file.name}" from Supabase storage?`,
                                  { path: file.path },
                                  file.path
                                )}
                              >
                                {workingTarget === file.path ? '…' : 'Delete'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
