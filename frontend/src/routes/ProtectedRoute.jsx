import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDefaultDashboardForRole, hasPermission } from '../utils/rbac';

export default function ProtectedRoute({
  children,
  allowedRoles = null,
  requiredPermission = null,
  loginPath = '/admin/login'
}) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to={loginPath} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback = getDefaultDashboardForRole(user.role);
    return (
      <div className="container py-5" style={{ maxWidth: '560px' }}>
        <div className="card ngo-card p-4 text-center">
          <span className="section-eyebrow mb-1">Access Restricted</span>
          <h3 className="fw-bold text-ngo-primary mb-2">Role Permission Required</h3>
          <p className="text-muted small mb-3">
            Your current role (<strong>{user.role}</strong>) does not have access to this area.
          </p>
          <div className="d-flex justify-content-center gap-2">
            <Link to={fallback} className="btn btn-ngo-primary">Go to My Dashboard</Link>
            <Link to="/" className="btn btn-outline-secondary">Public Website</Link>
          </div>
        </div>
      </div>
    );
  }

  if (requiredPermission && !hasPermission(user, requiredPermission)) {
    return (
      <div className="card ngo-card p-4">
        <span className="admin-eyebrow mb-1">Permission Restricted</span>
        <h4 className="fw-bold text-ngo-primary mb-2">Module Access Not Assigned</h4>
        <p className="text-muted small mb-3">
          This module requires the <code>{requiredPermission}</code> permission or Super Admin access. Contact a Super Admin to review your role permissions.
        </p>
        <div>
          <Link to="/admin" className="btn btn-ngo-primary btn-sm">Back to Admin Overview</Link>
        </div>
      </div>
    );
  }

  return children;
}
