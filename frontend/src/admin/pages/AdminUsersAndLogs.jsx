import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, ROLES, STAFF_PERMISSIONS, isAdminConsoleRole } from '../../utils/rbac';
import { validateEmail, validatePhone } from '../../utils/security';
import { adminService } from '../../services/adminService';
import { supabaseDataService } from '../../services/supabaseDataService';

function mapAdminUser(user) {
  const role = typeof user.role === 'string' ? user.role : user.role?.name;
  const permissions = Array.isArray(user.permissions)
    ? user.permissions
    : String(user.permissions || '').split(',').map((permission) => permission.trim()).filter(Boolean);

  return { ...user, role: role || 'DONOR', permissions, active: user.active !== false };
}

export function AdminUserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: ROLES.TRUST_STAFF,
    permissions: ['HELP_REQUESTS', 'ASSISTANCE_INTAKE']
  });
  const [editingUser, setEditingUser] = useState(null);
  const [directoryTab, setDirectoryTab] = useState('STAFF');
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const staffUsers = useMemo(() => users.filter((u) => isAdminConsoleRole(u.role)), [users]);
  const donorUsers = useMemo(() => users.filter((u) => u.role === ROLES.DONOR), [users]);
  const applicantUsers = useMemo(() => users.filter((u) => u.role === ROLES.ASSISTANCE_APPLICANT), [users]);

  const visibleUsers = useMemo(() => {
    const base = directoryTab === 'STAFF'
      ? staffUsers
      : directoryTab === 'DONORS'
        ? donorUsers
        : directoryTab === 'APPLICANTS'
          ? applicantUsers
          : users;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return base;
    return base.filter((u) => (
      `${u.fullName} ${u.email} ${u.phone || ''} ${u.uniqueId || ''} ${u.role}`
        .toLowerCase()
        .includes(q)
    ));
  }, [directoryTab, staffUsers, donorUsers, applicantUsers, users, searchTerm]);

  const loadUsers = async () => {
    try {
      const records = await adminService.listUsers();
      if (Array.isArray(records)) {
        return records.map(mapAdminUser);
      }
    } catch {
      // Fall back to direct Supabase query below
    }
    if (supabaseDataService.isEnabled()) {
      const remote = await supabaseDataService.fetchAdminUsers();
      if (remote) return remote.map(mapAdminUser);
    }
    throw new Error('Unable to load platform accounts.');
  };

  const refreshUsers = async () => {
    setUsers(await loadUsers());
  };

  useEffect(() => {
    let active = true;
    loadUsers()
      .then((records) => {
        if (active) setUsers(records);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || err.message || 'Unable to load platform accounts.');
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });

    return () => { active = false; };
  }, []);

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
      setError('Enter a valid active email address.');
      return;
    }
    if (!validatePhone(form.phone)) {
      setError('Enter a valid 10–15 digit phone number.');
      return;
    }
    setSubmitting(true);
    try {
      const invitation = await adminService.inviteUser({
        ...form,
        email: form.email.trim().toLowerCase(),
        permissions: form.role === ROLES.TRUST_STAFF ? form.permissions : []
      });
      setMessage(invitation.message || `Invitation sent to ${form.email}.`);
      setForm({
        fullName: '',
        email: '',
        phone: '',
        role: ROLES.TRUST_STAFF,
        permissions: ['HELP_REQUESTS', 'ASSISTANCE_INTAKE']
      });
      await refreshUsers();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Unable to send invitation.';
      if (msg.includes('VITE_API_BASE_URL')) {
        setError('Sending email invitations requires the Spring Boot backend (VITE_API_BASE_URL). In Supabase-only mode, create users in Supabase Dashboard → Authentication → Users and manage their roles here.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setError('');
    setMessage('');
    try {
      if (String(editingUser.fullName || '').trim().length < 2) {
        setError('Full name is required.');
        return;
      }
      if (!validatePhone(editingUser.phone)) {
        setError('Enter a valid 10–15 digit phone number.');
        return;
      }
      let savedUser;
      const updatePayload = {
        fullName: String(editingUser.fullName || '').trim(),
        phone: String(editingUser.phone || '').trim(),
        role: editingUser.role,
        permissions: editingUser.permissions || [],
        active: editingUser.active
      };
      try {
        savedUser = await adminService.updateUser(editingUser.id, updatePayload);
      } catch {
        if (supabaseDataService.isEnabled()) {
          savedUser = await supabaseDataService.updateAdminUserAccess(editingUser.id, {
            role: editingUser.role,
            permissions: editingUser.permissions || [],
            active: editingUser.active
          });
        } else {
          throw new Error('Unable to update user.');
        }
      }
      setUsers((current) => current.map((item) => (
        String(item.id) === String(savedUser.id) ? mapAdminUser(savedUser) : item
      )));
      setMessage(`Updated profile, permissions, and status for ${editingUser.email}.`);
      setEditingUser(null);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to update user.');
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!targetUser || String(targetUser.id) === String(currentUser?.id)) return;
    if (!window.confirm(`Permanently delete ${targetUser.email} (${ROLE_LABELS[targetUser.role] || targetUser.role}) from both the portal database and Supabase Auth? They will be able to register as a new user later.`)) return;
    setError('');
    setMessage('');
    try {
      await adminService.deleteUser(targetUser.id);
      setUsers((current) => current.filter((item) => String(item.id) !== String(targetUser.id)));
      if (editingUser && String(editingUser.id) === String(targetUser.id)) setEditingUser(null);
      setMessage(`Permanently deleted ${targetUser.email} from database and Supabase Auth.`);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to delete user.');
    }
  };

  return (
    <div>
      <div className="mb-4">
        <span className="admin-eyebrow">Super Admin Control</span>
        <h2 className="fw-bold text-ngo-primary mb-1">User, Role &amp; Staff Permission Management</h2>
        <p className="text-muted mb-0">
          Invite staff or additional Super Admins. Each person sets their own password through a private email link.
        </p>
      </div>

      {message && <div className="alert alert-success py-2 small" role="status">{message}</div>}
      {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}

      <div className="row g-4">
        <div className="col-xl-5">
          <form className="card ngo-card p-4" onSubmit={handleCreate} noValidate>
            <h5 className="fw-bold text-ngo-primary mb-1">Invite a user</h5>
            <p className="small text-muted mb-3">Supabase sends a one-time invitation link. No password is entered or stored here.</p>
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
                <label className="form-label small fw-semibold w-100">Phone *
                  <input type="tel" className="form-control mt-1" required placeholder="10–15 digits" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </label>
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold w-100">Role *
                <select className="form-select mt-1" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value={ROLES.TRUST_STAFF}>Trust Staff</option>
                  <option value={ROLES.SUPER_ADMIN}>Super Admin</option>
                  <option value="CONTENT_ADMIN">Trust Staff — Content</option>
                  <option value="DONATION_MANAGER">Trust Staff — Donations</option>
                  <option value="VOLUNTEER_MANAGER">Trust Staff — Volunteers</option>
                  <option value="PARTNERSHIP_MANAGER">Trust Staff — Partnerships</option>
                  <option value={ROLES.DONOR}>Donor</option>
                  <option value={ROLES.ASSISTANCE_APPLICANT}>Assistance Applicant</option>
                </select>
              </label>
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

            <button type="submit" className="btn btn-ngo-primary w-100" disabled={submitting}>
              {submitting ? 'Sending invitation…' : 'Send invitation'}
            </button>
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
                  <label className="form-label small fw-semibold w-100">Full Name
                    <input
                      className="form-control mt-1"
                      required
                      value={editingUser.fullName || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })}
                    />
                  </label>
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold w-100">Phone
                    <input
                      className="form-control mt-1"
                      value={editingUser.phone || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                    />
                  </label>
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold w-100">Role
                    <select
                      className="form-select mt-1"
                      value={editingUser.role}
                      disabled={String(editingUser.id) === String(currentUser?.id)}
                      onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                    >
                      <option value={ROLES.TRUST_STAFF}>Trust Staff</option>
                      <option value={ROLES.SUPER_ADMIN}>Super Admin</option>
                      <option value="CONTENT_ADMIN">Trust Staff — Content</option>
                      <option value="DONATION_MANAGER">Trust Staff — Donations</option>
                      <option value="VOLUNTEER_MANAGER">Trust Staff — Volunteers</option>
                      <option value="PARTNERSHIP_MANAGER">Trust Staff — Partnerships</option>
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
                      disabled={String(editingUser.id) === String(currentUser?.id)}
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

          <div className="row g-2 mb-3">
            <div className="col-sm-4">
              <div className="card ngo-card p-3 h-100">
                <div className="small text-muted">Admin &amp; Trust Staff</div>
                <div className="h4 fw-bold text-ngo-primary mb-0">{staffUsers.length}</div>
              </div>
            </div>
            <div className="col-sm-4">
              <div className="card ngo-card p-3 h-100">
                <div className="small text-muted">Registered Donors</div>
                <div className="h4 fw-bold text-ngo-secondary mb-0">{donorUsers.length}</div>
              </div>
            </div>
            <div className="col-sm-4">
              <div className="card ngo-card p-3 h-100">
                <div className="small text-muted">Assistance Applicants</div>
                <div className="h4 fw-bold text-dark mb-0">{applicantUsers.length}</div>
              </div>
            </div>
          </div>

          <div className="card ngo-card p-3">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
              <div className="btn-group btn-group-sm" role="group" aria-label="Account directory separation">
                <button
                  type="button"
                  className={`btn ${directoryTab === 'STAFF' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setDirectoryTab('STAFF')}
                >
                  Staff &amp; Admins ({staffUsers.length})
                </button>
                <button
                  type="button"
                  className={`btn ${directoryTab === 'DONORS' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setDirectoryTab('DONORS')}
                >
                  Donors ({donorUsers.length})
                </button>
                <button
                  type="button"
                  className={`btn ${directoryTab === 'APPLICANTS' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setDirectoryTab('APPLICANTS')}
                >
                  Applicants ({applicantUsers.length})
                </button>
                <button
                  type="button"
                  className={`btn ${directoryTab === 'ALL' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setDirectoryTab('ALL')}
                >
                  All ({users.length})
                </button>
              </div>
              <input
                type="search"
                className="form-control form-control-sm"
                style={{ maxWidth: '250px' }}
                placeholder="Search name, email, phone, ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {loadingUsers ? <div className="text-muted py-3">Loading platform accounts…</div> : null}
            {!loadingUsers && visibleUsers.length === 0 ? <div className="text-muted py-3">No matching accounts in this directory.</div> : null}
            {!loadingUsers && visibleUsers.length > 0 ? <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Unique ID</th>
                    <th>User</th>
                    <th>Role</th>
                    <th>Access / Scope</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((u) => (
                    <tr key={u.id}>
                      <td><code className="small">{u.uniqueId || '—'}</code></td>
                      <td>
                        <div className="fw-semibold">{u.fullName}</div>
                        <div className="small text-muted">{u.email}</div>
                        {u.phone && <div className="small text-muted">{u.phone}</div>}
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">{ROLE_LABELS[u.role] || u.role}</span>
                      </td>
                      <td className="small text-muted">
                        {u.role === ROLES.SUPER_ADMIN
                          ? 'Full System Access'
                          : u.role === ROLES.TRUST_STAFF
                            ? ((u.permissions || []).length ? `${u.permissions.length} modules` : 'None assigned')
                            : isAdminConsoleRole(u.role)
                              ? 'Role-scoped Console'
                              : 'Public Member'}
                      </td>
                      <td>
                        <span className={`badge ${u.active !== false ? 'bg-success' : 'bg-danger'}`}>
                          {u.active !== false ? 'ACTIVE' : 'SUSPENDED'}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => setEditingUser({ ...u, permissions: [...(u.permissions || [])] })}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            disabled={String(u.id) === String(currentUser?.id)}
                            onClick={() => handleDeleteUser(u)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminAuditLogs() {
  const { user } = useAuth();
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const fetchLogs = async () => {
    try {
      const records = await adminService.listAuditLogs();
      if (Array.isArray(records)) return records;
    } catch {
      // Fall back below
    }
    if (supabaseDataService.isEnabled()) {
      return await supabaseDataService.fetchAuditLogs();
    }
    throw new Error('Unable to load audit logs.');
  };

  useEffect(() => {
    let active = true;
    fetchLogs()
      .then((records) => {
        if (active) setAuditLogs((records || []).map((record) => ({
          ...record,
          timestamp: record.createdAt || record.timestamp,
          actorEmail: record.adminUser?.email || record.actorEmail || '—',
          actorRole: record.adminUser?.role?.name || record.actorRole || '—'
        })));
      })
      .catch((err) => {
        if (active) setLoadError(err.response?.data?.message || err.message || 'Unable to load audit logs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user?.id]);

  const actions = useMemo(() => ['ALL', ...new Set(auditLogs.map((l) => l.action))], [auditLogs]);
  const filtered = useMemo(() => auditLogs.filter((log) => {
    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;
    const text = `${log.actorEmail} ${log.actorRole} ${log.action} ${log.entityName} ${log.details}`.toLowerCase();
    return matchesAction && text.includes(query.toLowerCase());
  }), [auditLogs, actionFilter, query]);

  const handleDeleteLog = async (log) => {
    if (!window.confirm(`Delete audit log #${log.id} (${log.action})?`)) return;
    setLoadError('');
    setMessage('');
    setDeleting(true);
    try {
      await adminService.deleteAuditLog(log.id);
      setAuditLogs((prev) => prev.filter((item) => String(item.id) !== String(log.id)));
      setMessage(`Deleted audit log #${log.id}.`);
    } catch (err) {
      setLoadError(err.response?.data?.message || err.message || 'Unable to delete audit log.');
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteFiltered = async () => {
    const ids = filtered.map((l) => l.id).filter((id) => Number.isInteger(Number(id)));
    if (!ids.length) return;
    if (!window.confirm(`Delete ${ids.length} visible audit log entry(ies)?`)) return;
    setLoadError('');
    setMessage('');
    setDeleting(true);
    try {
      await adminService.deleteAuditLogs(ids);
      const removed = new Set(ids.map(String));
      setAuditLogs((prev) => prev.filter((item) => !removed.has(String(item.id))));
      setMessage(`Deleted ${ids.length} audit log entry(ies).`);
    } catch (err) {
      setLoadError(err.response?.data?.message || err.message || 'Unable to delete selected audit logs.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-4">
        <div>
          <span className="admin-eyebrow">Super Admin Security</span>
          <h2 className="fw-bold text-ngo-primary mb-1">Security &amp; Audit Logs</h2>
          <p className="text-muted mb-0">Review authentication attempts, role changes, gateway verifications, or delete unwanted log entries.</p>
        </div>
        {filtered.length > 0 && (
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            disabled={deleting}
            onClick={handleDeleteFiltered}
          >
            Delete Visible Logs ({filtered.length})
          </button>
        )}
      </div>

      {message && <div className="alert alert-success py-2 small" role="status">{message}</div>}
      {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
      {loading && <div className="text-muted py-3">Loading audit logs…</div>}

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
                <th>Actions</th>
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
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      disabled={deleting}
                      onClick={() => handleDeleteLog(log)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan="7" className="text-center text-muted py-3">No audit log entries found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
