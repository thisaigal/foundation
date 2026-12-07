import React, { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, ROLES, STAFF_PERMISSIONS } from '../../utils/rbac';
import { validateEmail, validatePasswordStrength } from '../../utils/security';

export function AdminUserManagement() {
  const { user: currentUser, users, createStaffOrUserByAdmin, updateUserAccessByAdmin } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: ROLES.TRUST_STAFF,
    permissions: ['HELP_REQUESTS', 'ASSISTANCE_INTAKE']
  });
  const [editingUser, setEditingUser] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const toggleFormPerm = (key) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((p) => p !== key)
        : [...prev.permissions, key]
    }));
  };

  const toggleEditPerm = (key) => {
    setEditingUser((prev) => ({
      ...prev,
      permissions: (prev.permissions || []).includes(key)
        ? prev.permissions.filter((p) => p !== key)
        : [...(prev.permissions || []), key]
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (form.fullName.trim().length < 2) {
      setError('Full name is required.');
      return;
    }
    if (!validateEmail(form.email)) {
      setError('Enter a valid email address.');
      return;
    }
    const pwdError = validatePasswordStrength(form.password);
    if (pwdError) {
      setError(pwdError);
      return;
    }
    try {
      await createStaffOrUserByAdmin(form);
      setMessage(`Created ${ROLE_LABELS[form.role] || form.role} account for ${form.email}.`);
      setForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        role: ROLES.TRUST_STAFF,
        permissions: ['HELP_REQUESTS', 'ASSISTANCE_INTAKE']
      });
    } catch (err) {
      setError(err.message || 'Unable to create user.');
    }
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setError('');
    setMessage('');
    try {
      updateUserAccessByAdmin(editingUser.id, {
        role: editingUser.role,
        permissions: editingUser.permissions || [],
        active: editingUser.active
      });
      setMessage(`Updated permissions and status for ${editingUser.email}.`);
      setEditingUser(null);
    } catch (err) {
      setError(err.message || 'Unable to update user.');
    }
  };

  return (
    <div>
      <div className="mb-4">
        <span className="admin-eyebrow">Super Admin Control</span>
        <h2 className="fw-bold text-ngo-primary mb-1">User, Role &amp; Staff Permission Management</h2>
        <p className="text-muted mb-0">
          Create Trust Staff accounts, assign roles, control module permissions, and activate or suspend accounts.
        </p>
      </div>

      {message && <div className="alert alert-success py-2 small">{message}</div>}
      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      <div className="row g-4">
        <div className="col-xl-5">
          <form className="card ngo-card p-4" onSubmit={handleCreate} noValidate>
            <h5 className="fw-bold text-ngo-primary mb-3">Create Staff / User Account</h5>
            <div className="mb-2">
              <label className="form-label small fw-semibold w-100">Full Name *
                <input className="form-control mt-1" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </label>
            </div>
            <div className="row g-2 mb-2">
              <div className="col-sm-7">
                <label className="form-label small fw-semibold w-100">Email *
                  <input type="email" className="form-control mt-1" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </label>
              </div>
              <div className="col-sm-5">
                <label className="form-label small fw-semibold w-100">Phone
                  <input className="form-control mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </label>
              </div>
            </div>
            <div className="row g-2 mb-3">
              <div className="col-sm-6">
                <label className="form-label small fw-semibold w-100">Temporary Password *
                  <input type="password" className="form-control mt-1" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </label>
              </div>
              <div className="col-sm-6">
                <label className="form-label small fw-semibold w-100">Role *
                  <select className="form-select mt-1" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value={ROLES.TRUST_STAFF}>Trust Staff</option>
                    <option value={ROLES.SUPER_ADMIN}>Super Admin</option>
                    <option value={ROLES.DONOR}>Donor</option>
                    <option value={ROLES.ASSISTANCE_APPLICANT}>Assistance Applicant</option>
                  </select>
                </label>
              </div>
            </div>

            {form.role === ROLES.TRUST_STAFF && (
              <div className="p-3 rounded bg-light border mb-3">
                <div className="small fw-bold text-ngo-primary mb-2">Assigned Staff Module Permissions</div>
                <div className="row g-2">
                  {STAFF_PERMISSIONS.map((perm) => (
                    <div className="col-sm-6" key={perm.key}>
                      <div className="form-check">
                        <input
                          id={`new-perm-${perm.key}`}
                          type="checkbox"
                          className="form-check-input"
                          checked={form.permissions.includes(perm.key)}
                          onChange={() => toggleFormPerm(perm.key)}
                        />
                        <label htmlFor={`new-perm-${perm.key}`} className="form-check-label small">{perm.label}</label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-ngo-primary w-100">+ Create Account</button>
          </form>
        </div>

        <div className="col-xl-7">
          {editingUser && (
            <form className="card ngo-card p-4 mb-4 border-primary" onSubmit={handleSaveEdit}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold text-ngo-primary mb-0">Edit Access · {editingUser.fullName}</h5>
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setEditingUser(null)} />
              </div>
              <div className="row g-3 mb-3">
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold w-100">Role
                    <select
                      className="form-select mt-1"
                      value={editingUser.role}
                      disabled={editingUser.id === currentUser?.id}
                      onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                    >
                      <option value={ROLES.TRUST_STAFF}>Trust Staff</option>
                      <option value={ROLES.SUPER_ADMIN}>Super Admin</option>
                      <option value={ROLES.DONOR}>Donor</option>
                      <option value={ROLES.ASSISTANCE_APPLICANT}>Assistance Applicant</option>
                    </select>
                  </label>
                </div>
                <div className="col-sm-6 d-flex align-items-end">
                  <div className="form-check mb-2">
                    <input
                      id="edit-user-active"
                      type="checkbox"
                      className="form-check-input"
                      disabled={editingUser.id === currentUser?.id}
                      checked={editingUser.active !== false}
                      onChange={(e) => setEditingUser({ ...editingUser, active: e.target.checked })}
                    />
                    <label htmlFor="edit-user-active" className="form-check-label small fw-semibold">Account Active</label>
                  </div>
                </div>
              </div>

              {editingUser.role === ROLES.TRUST_STAFF && (
                <div className="p-3 rounded bg-light border mb-3">
                  <div className="small fw-bold text-ngo-primary mb-2">Assigned Staff Permissions (Super-Admin settings remain excluded)</div>
                  <div className="row g-2">
                    {STAFF_PERMISSIONS.map((perm) => (
                      <div className="col-sm-6" key={perm.key}>
                        <div className="form-check">
                          <input
                            id={`edit-perm-${perm.key}`}
                            type="checkbox"
                            className="form-check-input"
                            checked={(editingUser.permissions || []).includes(perm.key)}
                            onChange={() => toggleEditPerm(perm.key)}
                          />
                          <label htmlFor={`edit-perm-${perm.key}`} className="form-check-label small">{perm.label}</label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-ngo-primary btn-sm">Save Access Policy</button>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditingUser(null)}>Cancel</button>
              </div>
            </form>
          )}

          <div className="card ngo-card p-3">
            <h5 className="fw-bold text-ngo-primary mb-3">Platform Accounts ({users.length})</h5>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Unique ID</th>
                    <th>User</th>
                    <th>Role</th>
                    <th>Permissions</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><code className="small">{u.uniqueId || '—'}</code></td>
                      <td>
                        <div className="fw-semibold">{u.fullName}</div>
                        <div className="small text-muted">{u.email}</div>
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">{ROLE_LABELS[u.role] || u.role}</span>
                      </td>
                      <td className="small text-muted">
                        {u.role === ROLES.SUPER_ADMIN
                          ? 'Full System Access'
                          : u.role === ROLES.TRUST_STAFF
                            ? ((u.permissions || []).length ? `${u.permissions.length} modules` : 'None assigned')
                            : 'Standard portal'}
                      </td>
                      <td>
                        <span className={`badge ${u.active !== false ? 'bg-success' : 'bg-danger'}`}>
                          {u.active !== false ? 'ACTIVE' : 'SUSPENDED'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => setEditingUser({ ...u, permissions: [...(u.permissions || [])] })}
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminAuditLogs() {
  const { auditLogs } = useAuth();
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const actions = useMemo(() => ['ALL', ...new Set(auditLogs.map((l) => l.action))], [auditLogs]);
  const filtered = useMemo(() => auditLogs.filter((log) => {
    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;
    const text = `${log.actorEmail} ${log.actorRole} ${log.action} ${log.entityName} ${log.details}`.toLowerCase();
    return matchesAction && text.includes(query.toLowerCase());
  }), [auditLogs, actionFilter, query]);

  return (
    <div>
      <div className="mb-4">
        <span className="admin-eyebrow">Super Admin Security</span>
        <h2 className="fw-bold text-ngo-primary mb-1">Security &amp; Audit Logs</h2>
        <p className="text-muted mb-0">Review authentication attempts, role changes, gateway verifications, and request updates.</p>
      </div>

      <div className="card ngo-card p-3 mb-4">
        <div className="row g-2">
          <div className="col-md-7">
            <input
              className="form-control"
              placeholder="Filter by actor email, action, or details..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="col-md-5">
            <select className="form-select" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
              {actions.map((act) => <option key={act} value={act}>{act}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="card ngo-card p-3">
        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Role</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td className="small text-muted text-nowrap">{String(log.timestamp).replace('T', ' ').slice(0, 19)}</td>
                  <td className="small">{log.actorEmail}</td>
                  <td><span className="badge bg-light text-dark border">{log.actorRole}</span></td>
                  <td><code>{log.action}</code></td>
                  <td className="small">{log.entityName}</td>
                  <td className="small text-muted">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
