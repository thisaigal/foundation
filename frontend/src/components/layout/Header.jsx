import React from 'react';
import AnnouncementBar from './AnnouncementBar';
import Navbar from './Navbar';

export default function Header() {
  return (
    <header>
      <AnnouncementBar />
      <Navbar />
    </header>
  );
}
