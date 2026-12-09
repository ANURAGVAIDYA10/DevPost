
import React, { useState } from "react";

import Dashboard from "./pages/Dashboard";
import Delegation from "./components/Delegation/Delegation";
import EaziLogo from "./components/EaziLogo";

import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState("incidents");

  return (
    <div className="eazi-app">
      {/* MAIN PRODUCT NAVBAR */}
      <header className="eazi-product-header">

        {/* BRAND */}
        <div className="eazi-brand">
          <EaziLogo />

          <div className="eazi-brand-copy">
            <strong>Eazi Solutions</strong>
            <span>INTELLIGENT OPERATIONS PLATFORM</span>
          </div>
        </div>

        <div className="eazi-header-divider" />

        {/* MAIN NAVIGATION */}
        <nav
          className="eazi-main-navigation"
          aria-label="Main navigation"
        >
          {/* INCIDENT MANAGEMENT */}
          <button
            type="button"
            className={`eazi-nav-tab ${
              activeTab === "incidents" ? "active" : ""
            }`}
            onClick={() => setActiveTab("incidents")}
            aria-current={
              activeTab === "incidents" ? "page" : undefined
            }
          >
            <span className="eazi-nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3L21 19H3L12 3Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 9V13"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle
                  cx="12"
                  cy="16"
                  r="1"
                  fill="currentColor"
                />
              </svg>
            </span>

            <span className="eazi-nav-label">
              Incident Management
            </span>

            {activeTab === "incidents" && (
              <span className="eazi-nav-indicator" />
            )}
          </button>

          {/* DELEGATION */}
          <button
            type="button"
            className={`eazi-nav-tab ${
              activeTab === "delegation" ? "active" : ""
            }`}
            onClick={() => setActiveTab("delegation")}
            aria-current={
              activeTab === "delegation" ? "page" : undefined
            }
          >
            <span className="eazi-nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M7 7H19M19 7L15 3M19 7L15 11"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M17 17H5M5 17L9 13M5 17L9 21"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>

            <span className="eazi-nav-label">
              Delegation
            </span>

            {activeTab === "delegation" && (
              <span className="eazi-nav-indicator" />
            )}
          </button>
        </nav>

        <div className="eazi-header-spacer" />

        {/* WORKSPACE STATUS */}
        <div className="eazi-workspace-indicator">
          <span className="eazi-workspace-dot" />
          <span>JIRA WORKSPACE</span>
        </div>

      </header>

      {/* PAGE CONTENT */}
      <main className="eazi-main-content">
        {activeTab === "incidents" ? (
          <Dashboard />
        ) : (
          <Delegation />
        )}
      </main>
    </div>
  );
}

export default App;
