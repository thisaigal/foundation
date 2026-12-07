import React from 'react';
import { Link } from 'react-router-dom';

export default function AnnouncementBar() {
  return (
    <div className="announcement-bar py-2 px-3 small text-center">
      <span>
        Section 80G Tax-Exempt Humanitarian Support · Empowering Communities Through 12 Core
        Programmes &amp; 4 Specialised Institutions
      </span>
      <Link to="/donate" className="fw-semibold ms-2 text-decoration-underline">
        Donate Now &rarr;
      </Link>
    </div>
  );
}
