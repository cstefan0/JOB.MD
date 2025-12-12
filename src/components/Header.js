import React from 'react';
import './Header.css';

function Header() {
  return (
    <header className="site-header">
      <div className="header-shell rounded-xxl">
        <div className="left">
          <div className="brand">
            <div className="logo-icon">JJ</div>
            <div className="site-title">JobJob</div>
          </div>
        </div>

        <div className="center nav-links">
          <button className="nav-link">Cont</button>
          <button className="nav-link">Istoric</button>
          <button className="nav-link">Rubrici</button>
          <button className="nav-link">Profesii</button>
          <button className="nav-link">Contact</button>
        </div>

        <div className="right actions">
          <button className="cv-btn">CV</button>
          <button className="locale">RO ▾</button>
          <button className="icon-btn">☀️</button>
          <button className="icon-btn">☰</button>
        </div>
      </div>
    </header>
  );
}

export default Header;