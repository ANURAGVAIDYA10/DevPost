import React from "react";

function Header() {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <div className="topbar-logo">
          <span>E</span>
        </div>

        <div className="topbar-brand-copy">
          <h1>Eazi Solutions</h1>
          <p>INTELLIGENT OPERATIONS PLATFORM</p>
        </div>
      </div>

      <div className="topbar-status">
        <span className="topbar-status-dot" />
        <span>DEVELOPMENT</span>
      </div>
    </header>
  );
}

export default Header;