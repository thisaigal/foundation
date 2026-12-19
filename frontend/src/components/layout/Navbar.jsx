import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, getDefaultDashboardForRole, isAdminConsoleRole } from '../../utils/rbac';

const PROGRAMME_LINKS = [
  ['/programmes/child-protection', 'Child Protection'], ['/programmes/education-learning', 'Education & Learning'],
  ['/programmes/health-nutrition', 'Health & Nutrition'], ['/programmes/women-empowerment', 'Women Empowerment'],
  ['/programmes/youth-development', 'Youth Development'], ['/programmes/skill-development-livelihoods', 'Skills & Livelihoods'],
  ['/programmes/environment-climate-action', 'Environment & Climate'], ['/programmes/water-sanitation-hygiene', 'Water, Sanitation & Hygiene'],
  ['/programmes/rural-development', 'Rural Development'], ['/programmes/disability-inclusion', 'Disability Inclusion'],
  ['/programmes/sports-cultural-development', 'Sports & Culture'], ['/programmes/emergency-community-support', 'Emergency Support']
];

export default function Navbar() {
  const { user, logout, programmes } = useAuth();
  const visibleProgrammeLinks = programmes && programmes.length
    ? programmes.slice(0, 12).map((p) => [`/programmes/${p.slug}`, p.title])
    : PROGRAMME_LINKS;
  const location = useLocation();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);
  const toggle = (name) => setOpenMenu((current) => (current === name ? null : name));
  const closeAll = () => { setOpenMenu(null); setMobileOpen(false); };
  const closeMenu = () => setOpenMenu(null);
  const exploreActive = ['/about/', '/programmes', '/institutions'].some((prefix) => location.pathname.startsWith(prefix));
  const mediaActive = ['/news', '/gallery', '/videos'].some((prefix) => location.pathname.startsWith(prefix));

  const dashboardPath = user ? getDefaultDashboardForRole(user.role) : '/login';
  const dashboardLabel = user && isAdminConsoleRole(user.role)
    ? 'Admin Console'
    : user?.role === 'DONOR'
      ? 'Donor Dashboard'
      : 'My Requests';

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) closeAll();
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') closeAll();
    };
    document.addEventListener('pointerdown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleLogout = () => {
    closeAll();
    logout();
    navigate('/');
  };

  return (
    <nav ref={navRef} className="navbar navbar-expand-xl sticky-top plasma-navbar">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2" to="/" onClick={closeMenu}>
          <img className="brand-mark" src="/images/thisaigal-logo.png" alt="ThisaiGal logo" />
          <img className="brand-wordmark" src="/images/thisaigal-wordmark.png" alt="ThisaiGal Humanitarian Platform" />
        </Link>
        <button className="navbar-toggler" type="button" onClick={() => setMobileOpen((value) => !value)} aria-label="Toggle navigation" aria-controls="primary-navigation" aria-expanded={mobileOpen}>
          <span className="navbar-toggler-icon" />
        </button>
        <div id="primary-navigation" className={`collapse navbar-collapse ${mobileOpen ? 'show' : ''}`}>
          <ul className="navbar-nav mx-auto align-items-lg-center">
            <li className="nav-item"><NavLink className="nav-link" to="/" end onClick={closeMenu}>Home</NavLink></li>
            <li className="nav-item plasma-nav-menu">
              <button className={`nav-link nav-trigger ${openMenu === 'explore' || exploreActive ? 'active' : ''}`} type="button" onClick={() => toggle('explore')} aria-expanded={openMenu === 'explore'}>
                Explore <span className="nav-chevron">⌄</span>
              </button>
              <div className={`plasma-menu-panel ${openMenu === 'explore' ? 'show' : ''}`}>
                <div className="plasma-menu-feature">
                  <span className="menu-kicker">Our mission</span>
                  <h3>Small actions.<br />Lasting dignity.</h3>
                  <p>Explore the people, programmes, and partners creating practical change across Tamil Nadu.</p>
                  <Link to="/about/story" onClick={closeMenu}>Discover our story <span>↗</span></Link>
                </div>
                <div className="plasma-menu-links">
                  <div>
                    <span className="menu-kicker">Our work</span>
                    <div className="plasma-link-grid">
                      {visibleProgrammeLinks.map(([to, label]) => <Link key={to} to={to} onClick={closeMenu}>{label}<span>↗</span></Link>)}
                    </div>
                    <Link className="menu-view-all" to="/programmes" onClick={closeMenu}>View all programmes <span>→</span></Link>
                  </div>
                  <div className="plasma-menu-secondary">
                    <span className="menu-kicker">About &amp; support</span>
                    <Link to="/about/vision-mission" onClick={closeMenu}>Vision &amp; mission <span>↗</span></Link>
                    <Link to="/about/governance" onClick={closeMenu}>Governance &amp; transparency <span>↗</span></Link>
                    <Link to="/institutions" onClick={closeMenu}>Our institutions <span>↗</span></Link>
                    <Link to="/request-assistance" onClick={closeMenu}>Request assistance <span>↗</span></Link>
                    <Link to="/track-request" onClick={closeMenu}>Check request status <span>↗</span></Link>
                  </div>
                </div>
              </div>
            </li>
            <li className="nav-item"><NavLink className="nav-link" to="/impact" end onClick={closeMenu}>Impact</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/help-requests" onClick={closeMenu}>Help requests</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/impact/stories" onClick={closeMenu}>Stories</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/activities" onClick={closeMenu}>Activities</NavLink></li>
            <li className="nav-item plasma-nav-menu">
              <button className={`nav-link nav-trigger ${openMenu === 'media' || mediaActive ? 'active' : ''}`} type="button" onClick={() => toggle('media')} aria-expanded={openMenu === 'media'}>
                Media <span className="nav-chevron">⌄</span>
              </button>
              <div className={`dropdown-menu plasma-small-menu ${openMenu === 'media' ? 'show' : ''}`}>
                <Link className="dropdown-item" to="/news" onClick={closeMenu}>Latest news &amp; events</Link>
                <Link className="dropdown-item" to="/gallery" onClick={closeMenu}>Photo gallery</Link>
                <Link className="dropdown-item" to="/videos" onClick={closeMenu}>Video gallery</Link>
              </div>
            </li>
            <li className="nav-item"><NavLink className="nav-link" to="/contact" onClick={closeMenu}>Contact</NavLink></li>
          </ul>
          <div className="plasma-nav-actions">
            <NavLink to="/donate" className={({ isActive }) => `btn btn-plasma-outline ${isActive ? 'is-active' : ''}`} onClick={closeMenu}>Donate</NavLink>
            {user ? (
              <div className="position-relative plasma-nav-menu">
                <button
                  type="button"
                  className="btn btn-plasma-primary"
                  onClick={() => toggle('account')}
                  aria-expanded={openMenu === 'account'}
                >
                  {user.fullName?.split(' ')[0] || 'Account'} <span className="nav-chevron">⌄</span>
                </button>
                <div className={`dropdown-menu dropdown-menu-end plasma-small-menu ${openMenu === 'account' ? 'show' : ''}`}>
                  <div className="px-2 py-1 small text-muted border-bottom mb-1">
                    <div className="fw-semibold text-ngo-primary">{user.fullName}</div>
                    <div>{ROLE_LABELS[user.role] || user.role}</div>
                    {user.uniqueId && <div>ID: <code>{user.uniqueId}</code></div>}
                  </div>
                  <Link className="dropdown-item" to={dashboardPath} onClick={closeMenu}>{dashboardLabel}</Link>
                  <Link className="dropdown-item" to="/track-request" onClick={closeMenu}>Check Request Status</Link>
                  <button type="button" className="dropdown-item text-danger" onClick={handleLogout}>Sign Out</button>
                </div>
              </div>
            ) : (
              <>
                <NavLink to="/login" className={({ isActive }) => `btn btn-plasma-outline ${isActive ? 'is-active' : ''}`} onClick={closeMenu}>Sign In</NavLink>
                <NavLink to="/get-involved/volunteer" className={({ isActive }) => `btn btn-plasma-primary ${isActive ? 'is-active' : ''}`} onClick={closeMenu}>Get involved <span>↗</span></NavLink>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
