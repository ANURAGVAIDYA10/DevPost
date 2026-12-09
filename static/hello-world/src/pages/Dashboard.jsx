
import React, { useState } from "react";

import useDashboard from "../hooks/useDashboard";

import Header from "../components/Header";
import EaziLogo from "../components/EaziLogo";

import StatCard from "../components/StatCard";
import RecentIssues from "../components/RecentIssues";
import InvestigationPanel from "../components/InvestigationPanel";
import IncidentAnalytics from "../components/IncidentAnalytics";

import IncidentTriage from "../components/Triage/IncidentTriage";
import ResolutionPlanner from "../components/ResolutionPlanner/ResolutionPlanner";
import Postmortem from "../components/Postmortem/Postmortem";
import ChangeImpact from "../components/ChangeImpact/ChangeImpact";

import "../styles/triage.css";
import "../styles/changeImpact.css";
import "../styles/dashboard.css";

function Dashboard() {
  const [showAnalytics, setShowAnalytics] = useState(false);

  const {
    dashboard,
    loading,
    error,
    stats,

    analytics,
    analyticsLoading,
    analyticsError,
    refreshAnalytics,

    investigating,
    selectedIssue,
    investigation,
    investigationError,

    rcaLoading,
    rcaReport,
    rcaError,

    timeline,
    timelineLoading,
    timelineError,

    similarIncidents,
    similarLoading,
    similarError,

    resolutionPlan,
    resolutionLoading,
    resolutionError,

    postmortem,
    postmortemLoading,
    postmortemError,

    investigateIssue,
    runRCA,
    loadTimeline,
    loadSimilarIncidents,
    generatePlan,
    generateIncidentPostmortem,
  } = useDashboard();

  const navigationItems = [
    { id: "recent-issues", label: "Incidents" },
    { id: "investigation", label: "Investigation" },
    { id: "change-impact", label: "Change Impact" },
    { id: "incident-triage", label: "Smart Triage" },
    { id: "resolution-planner", label: "Resolution" },
    { id: "postmortem", label: "Postmortem" },
  ];

  function toggleAnalytics() {
    setShowAnalytics((previous) => !previous);
  }

  return (
    <div className="incidentiq">

      {/* PAGE HEADER */}
      <Header />

      {/* WELCOME / INCIDENT COMMAND CENTER */}
      <section className="welcome">
        <div className="welcome-content">

          <span className="welcome-eyebrow">
            INCIDENT INTELLIGENCE PLATFORM
          </span>

          <div className="welcome-title-row">
            <EaziLogo className="eazi-page-logo" />

            <h2>Incident Command Center</h2>
          </div>

          <p>
            Monitor, investigate and resolve incidents with
            intelligent, evidence-based insights.
          </p>

          <div className="project-indicator">
            <span className="project-indicator-dot" />

            <span>
              All Projects
              {dashboard?.projectCount !== undefined &&
                ` · ${dashboard.projectCount} accessible`}
            </span>
          </div>

        </div>

        <div className="dashboard-status">
          <span className="status-dot" />
          Development Environment
        </div>
      </section>

      {/* QUICK NAVIGATION */}
      <nav
        className="dashboard-nav"
        aria-label="Dashboard navigation"
      >
        <span className="dashboard-nav-label">
          QUICK ACCESS
        </span>

        <div className="dashboard-nav-links">

          <button
            type="button"
            className={`dashboard-nav-analytics ${
              showAnalytics ? "active" : ""
            }`}
            onClick={toggleAnalytics}
            aria-expanded={showAnalytics}
            aria-controls="incident-analytics"
          >
            <i className="fa-solid fa-chart-line" />

            Analytics

            <i
              className={`fa-solid ${
                showAnalytics
                  ? "fa-chevron-up"
                  : "fa-chevron-down"
              } analytics-nav-chevron`}
            />
          </button>

          {navigationItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
            >
              {item.label}
            </a>
          ))}

        </div>
      </nav>

      {/* LOADING STATE */}
      {loading && (
        <div className="dashboard-message">
          <span className="loading-indicator" />
          Loading Jira data...
        </div>
      )}

      {/* ERROR STATE */}
      {error && (
        <div
          className="dashboard-error"
          role="alert"
        >
          <strong>Unable to load Jira data</strong>
          <p>{error}</p>
        </div>
      )}

      {/* INCIDENT STATISTICS */}
      <section
        className="stats"
        aria-label="Incident statistics"
      >
        {stats.map((item) => (
          <StatCard
            key={item.title}
            item={item}
            loading={loading}
          />
        ))}
      </section>

      {/* COLLAPSIBLE ANALYTICS */}
      {showAnalytics && (
        <section
          id="incident-analytics"
          className="dashboard-section analytics-section"
        >
          <IncidentAnalytics
            analytics={analytics}
            loading={analyticsLoading}
            error={analyticsError}
            onRefresh={refreshAnalytics}
          />
        </section>
      )}

      {/* MAIN DASHBOARD WORKSPACE */}
      <section className="content">

        {/* LEFT WORKSPACE */}
        <div className="dashboard-left-column">

          {/* RECENT ISSUES */}
          <section
            id="recent-issues"
            className="dashboard-section"
          >
            <RecentIssues
              issues={dashboard?.recentIssues || []}
              loading={loading}
              investigating={investigating}
              rcaLoading={rcaLoading}
              onInvestigate={investigateIssue}
            />
          </section>

          {/* CHANGE IMPACT */}
          <section
            id="change-impact"
            className="dashboard-section"
          >
            <ChangeImpact />
          </section>

          {/* SMART INCIDENT TRIAGE */}
          <section
            id="incident-triage"
            className="dashboard-section"
          >
            <IncidentTriage
              selectedIssue={selectedIssue}
            />
          </section>

          {/* RESOLUTION PLANNER */}
          <section
            id="resolution-planner"
            className="dashboard-section"
          >
            <ResolutionPlanner
              selectedIssue={selectedIssue}
              rcaReport={rcaReport}
              plan={resolutionPlan}
              loading={resolutionLoading}
              error={resolutionError}
              onGeneratePlan={generatePlan}
            />
          </section>

          {/* POSTMORTEM */}
          <section
            id="postmortem"
            className="dashboard-section"
          >
            <Postmortem
              selectedIssue={selectedIssue}
              report={postmortem}
              loading={postmortemLoading}
              error={postmortemError}
              onGenerate={generateIncidentPostmortem}
            />
          </section>

        </div>

        {/* RIGHT WORKSPACE */}
        <div
          id="investigation"
          className="dashboard-right-column"
        >
          <InvestigationPanel
            selectedIssue={selectedIssue}
            investigating={investigating}
            investigation={investigation}
            investigationError={investigationError}

            rcaLoading={rcaLoading}
            rcaReport={rcaReport}
            rcaError={rcaError}

            timeline={timeline}
            timelineLoading={timelineLoading}
            timelineError={timelineError}

            similarIncidents={similarIncidents}
            similarLoading={similarLoading}
            similarError={similarError}

            onRunRCA={runRCA}
            onRefreshTimeline={loadTimeline}
            onRefreshSimilar={loadSimilarIncidents}
          />
        </div>

      </section>

      {/* FOOTER */}
      <footer className="dashboard-footer">
        <strong>IncidentIQ</strong>

        <span>
          From Incident to Insight. From Insight to Resolution.
        </span>
      </footer>

    </div>
  );
}

export default Dashboard;
