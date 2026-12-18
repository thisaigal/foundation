import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Footer() {
  const { institutions } = useAuth();
  const visibleInstitutions = Array.isArray(institutions) ? institutions : [];

  return (
    <footer className="site-footer text-white pt-5 pb-4 mt-5">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <h5 className="fw-bold">ThisaiGal Humanitarian Platform</h5>
            <p className="small text-white-50">
              Ensure Empowerment and Dignity for All. Combining grassroots community development
              with transparent, audited humanitarian programmes.
            </p>
            <p className="small mb-0">
              #6, Sri Ganesh Nagar, Vazhudareddy, Villuppuram - 605401<br />
              Email: thisaigalfoundation@gmail.com
            </p>
          </div>

          <div className="col-lg-3 col-6">
            <h6 className="fw-semibold">Our Work</h6>
            <ul className="list-unstyled small d-grid gap-1">
              <li><Link to="/programmes" className="text-white-50 text-decoration-none">All Programmes</Link></li>
              {visibleInstitutions.map((inst) => {
                const label = inst.code && inst.name && !inst.name.toLowerCase().startsWith(inst.code.toLowerCase())
                  ? `${inst.code} — ${inst.name}`
                  : (inst.name || inst.code);
                return (
                  <li key={inst.id || inst.slug || inst.code}>
                    <Link to={`/institutions/${inst.slug}`} className="text-white-50 text-decoration-none">
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="col-lg-2 col-6">
            <h6 className="fw-semibold">Get Involved</h6>
            <ul className="list-unstyled small d-grid gap-1">
              <li><Link to="/donate" className="text-white-50 text-decoration-none">Donate Now</Link></li>
              <li><Link to="/campaigns" className="text-white-50 text-decoration-none">Campaigns</Link></li>
              <li><Link to="/get-involved/volunteer" className="text-white-50 text-decoration-none">Become a Volunteer</Link></li>
              <li><Link to="/get-involved/partnerships" className="text-white-50 text-decoration-none">CSR Partnerships</Link></li>
              <li><Link to="/impact/reports" className="text-white-50 text-decoration-none">Annual Reports</Link></li>
            </ul>
          </div>

          <div className="col-lg-3">
            <h6 className="fw-semibold">Governance &amp; Policies</h6>
            <ul className="list-unstyled small d-grid gap-1">
              <li><Link to="/admin/login" className="text-white-50 text-decoration-none">Admin Access</Link></li>
              <li><Link to="/privacy-policy" className="text-white-50 text-decoration-none">Privacy Policy</Link></li>
              <li><Link to="/terms" className="text-white-50 text-decoration-none">Terms &amp; Conditions</Link></li>
              <li><Link to="/donation-policy" className="text-white-50 text-decoration-none">Donation &amp; Refund Policy</Link></li>
              <li><Link to="/child-safeguarding" className="text-white-50 text-decoration-none">Child Safeguarding</Link></li>
              <li><Link to="/accessibility" className="text-white-50 text-decoration-none">Accessibility</Link></li>
            </ul>
          </div>
        </div>

        <hr className="border-secondary my-4" />
        <div className="d-flex flex-wrap justify-content-between small text-white-50">
          <span>&copy; {new Date().getFullYear()} ThisaiGal Humanitarian Platform.</span>
          <span>Section 80G Registered Public Charitable Trust</span>
        </div>
      </div>
    </footer>
  );
}
