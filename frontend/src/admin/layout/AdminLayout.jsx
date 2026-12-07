import React from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, ROLES, hasPermission } from '../../utils/rbac';

const ADMIN_NAV = [
  { to: '/admin', label: '1. Dashboard Overview', end: true, permission: null },
  { to: '/admin/content', label: '2. Website Content', permission: 'CONTENT' },
  { to: '/admin/help-requests', label: '3. Help Requests', permission: 'HELP_REQUESTS' },
  { to: '/admin/assistance-requests', label: '4. Direct Assistance Intake', permission: 'ASSISTANCE_INTAKE' },
  { to: '/admin/contributors', label: '5. Supporters', permission: 'SUPPORTERS' },
  { to: '/admin/contributions', label: '6. Contributions', permission: 'CONTRIBUTIONS' },
  { to: '/admin/about', label: '7. About Management', permission: 'CONTENT' },
  { to: '/admin/programmes', label: '8. Programme Management', permission: 'PROGRAMMES' },
  { to: '/admin/institutions', label: '9. Institution Management', permission: 'INSTITUTIONS' },
  { to: '/admin/campaigns', label: '10. Campaign Management', permission: 'CAMPAIGNS' },
  { to: '/admin/donations', label: '11. Donation Management', permission: 'DONATIONS' },
  { to: '/admin/volunteers', label: '12. Volunteer Management', permission: 'VOLUNTEERS' },
  { to: '/admin/partnerships', label: '13. Partnership Management', permission: 'PARTNERSHIPS' },
  { to: '/admin/news', label: '14. News Management', permission: 'CONTENT' },
  { to: '/admin/gallery', label: '15. Gallery Management', permission: 'CONTENT' },
  { to: '/admin/impact', label: '16. Impact Management', permission: 'CONTENT' },
  { to: '/admin/enquiries', label: '17. Contact Management', permission: 'ENQUIRIES' },
  { to: '/admin/testimonials', label: '18. Testimonials', permission: 'CONTENT' },
  { to: '/admin/subscribers', label: '19. Newsletter Subscribers', permission: 'ENQUIRIES' },
  { to: '/admin/users', label: '20. User & Role Management', permission: 'USER_MANAGEMENT' },
  { to: '/admin/audit-logs', label: '21. Audit Logs', permission: 'AUDIT_LOGS' },
  { to: '/admin/reports', label: '22. Reports & Analytics', permission: 'REPORTS', superAdminOnly: true },
  { to: '/admin/settings', label: '23. Settings', permission: 'SETTINGS' }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const visibleNav = ADMIN_NAV.filter((item) => (
    (!item.superAdminOnly || user?.role === ROLES.SUPER_ADMIN)
    && hasPermission(user, item.permission)
  ));

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="container-fluid">
      <div className="row">
        <aside className="col-lg-3 col-xl-2 admin-sidebar p-3 d-flex flex-column">
          <div className="fw-bold fs-5 mb-3 pb-2 border-bottom border-secondary">
            TrustConnect Console
          </div>
          <nav className="nav flex-column gap-1 flex-grow-1">
            {visibleNav.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
                {item.label}
              </NavLink>
            ))}
          </nav>
          <Link to="/" className="btn btn-outline-light btn-sm mt-3">&larr; Public Website</Link>
        </aside>

        <div className="col-lg-9 col-xl-10 p-0 bg-light min-vh-100 d-flex flex-column">
          <header className="bg-white border-bottom px-4 py-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span className="fw-semibold text-ngo-primary">
              Signed in: {user?.fullName}{' '}
              <span className="badge bg-ngo-secondary ms-2">{ROLE_LABELS[user?.role] || user?.role}</span>
            </span>
            <button className="btn btn-outline-danger btn-sm" onClick={handleLogout}>Sign Out</button>
          </header>
          <main className="p-4 flex-grow-1">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
