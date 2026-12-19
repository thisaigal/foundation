import React from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, ROLES, hasPermission } from '../../utils/rbac';

const ADMIN_NAV_GROUPS = [
  {
    heading: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard Overview', end: true, permission: null }
    ]
  },
  {
    heading: 'Urgent Aid & Intake',
    items: [
      { to: '/admin/assistance-requests', label: 'Assistance Applications', permission: 'ASSISTANCE_INTAKE' },
      { to: '/admin/urgent-donations', label: 'Urgent Donation Cards', permission: 'HELP_REQUESTS' },
      { to: '/admin/help-requests', label: 'Public Help Requests', permission: 'HELP_REQUESTS' },
      { to: '/admin/contributions', label: 'Help Pledges', permission: 'CONTRIBUTIONS' }
    ]
  },
  {
    heading: 'Website & Media',
    items: [
      { to: '/admin/content', label: 'Content Studio (All Cards)', permission: 'CONTENT' },
      { to: '/admin/vision-mission', label: 'Vision & Mission', permission: 'CONTENT' },
      { to: '/admin/partners-network', label: 'Partner Network', permission: 'CONTENT' },
      { to: '/admin/annual-reports', label: 'Annual Reports', permission: 'CONTENT' },
      { to: '/admin/policies', label: 'Policies & Legal', permission: 'CONTENT' },
      { to: '/admin/institutions', label: 'Institutions', permission: 'INSTITUTIONS' },
      { to: '/admin/programmes', label: 'Programmes', permission: 'PROGRAMMES' },
      { to: '/admin/campaigns', label: 'Campaigns', permission: 'CAMPAIGNS' },
      { to: '/admin/news', label: 'News & Events', permission: 'CONTENT' },
      { to: '/admin/activities', label: 'Activity Cards', permission: 'CONTENT' },
      { to: '/admin/gallery', label: 'Photo Gallery', permission: 'CONTENT' },
      { to: '/admin/impact', label: 'Impact & Stories', permission: 'CONTENT' }
    ]
  },
  {
    heading: 'Donations & Community',
    items: [
      { to: '/admin/donations', label: 'Donations & Lookup', permission: 'DONATIONS' },
      { to: '/admin/volunteers', label: 'Volunteers', permission: 'VOLUNTEERS' },
      { to: '/admin/partnerships', label: 'Partnerships', permission: 'PARTNERSHIPS' },
      { to: '/admin/enquiries', label: 'Contact Enquiries', permission: 'ENQUIRIES' },
      { to: '/admin/subscribers', label: 'Newsletter', permission: 'ENQUIRIES' }
    ]
  },
  {
    heading: 'Administration',
    items: [
      { to: '/admin/users', label: 'Users & Permissions', permission: 'USER_MANAGEMENT' },
      { to: '/admin/audit-logs', label: 'Audit Logs', permission: 'AUDIT_LOGS' },
      { to: '/admin/storage', label: 'DB & Storage Usage', permission: 'REPORTS', superAdminOnly: true },
      { to: '/admin/reports', label: 'Reports & Export', permission: 'REPORTS', superAdminOnly: true }
    ]
  }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const visibleGroups = ADMIN_NAV_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => (
        (!item.superAdminOnly || user?.role === ROLES.SUPER_ADMIN)
        && hasPermission(user, item.permission)
      ))
    }))
    .filter((group) => group.items.length > 0);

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
          <nav className="nav flex-column gap-3 flex-grow-1">
            {visibleGroups.map((group) => (
              <div key={group.heading}>
                <div className="text-uppercase small fw-bold px-2 mb-1" style={{ fontSize: '0.68rem', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.55)' }}>
                  {group.heading}
                </div>
                <div className="d-flex flex-column gap-1">
                  {group.items.map((item) => (
                    <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              </div>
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
