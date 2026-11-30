
import React from "react";

import useDashboard from "../hooks/useDashboard";

import Header from "../components/Header";
import StatCard from "../components/StatCard";
import RecentIssues from "../components/RecentIssues";
import InvestigationPanel from "../components/InvestigationPanel";

import IncidentTriage from "../components/Triage/IncidentTriage";
import ResolutionPlanner from "../components/ResolutionPlanner/ResolutionPlanner";
import Postmortem from "../components/Postmortem/Postmortem";
import ChangeImpact from "../components/ChangeImpact/ChangeImpact";

import "../styles/triage.css";
import "../styles/changeImpact.css";

function Dashboard() {
  const {
    dashboard,
    loading,
    error,
    stats,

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

  return (
    <div className="incidentiq">
      <Header />

      {/* WELCOME */}
      <section className="welcome">
        <div>
          <span className="welcome-eyebrow">
            INCIDENT INTELLIGENCE PLATFORM
          </span>

          <h2>Incident Command Center</h2>

          <p>
            Monitor, investigate and resolve incidents with
            intelligent, evidence-based insights.
          </p>

          <span className="project-indicator">
            Project: {dashboard?.projectKey || "Loading..."}
          </span>
        </div>

        <div className="dashboard-status">
          <span className="status-dot" />
          Development Environment
        </div>
      </section>

      {/* QUICK NAVIGATION */}
      <nav className="dashboard-nav" aria-label="Dashboard navigation">
        <span className="dashboard-nav-label">QUICK ACCESS</span>

        <div className="dashboard-nav-links">
          {navigationItems.map((item) => (
            <a key={item.id} href={`#${item.id}`}>
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      {/* LOADING */}
      {loading && (
        <div className="dashboard-message">
          <span className="loading-indicator" />
          Loading Jira data...
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="dashboard-error" role="alert">
          <strong>Unable to load Jira data</strong>
          <p>{error}</p>
        </div>
      )}

      {/* STATISTICS */}
      <section className="stats" aria-label="Incident statistics">
        {stats.map((item) => (
          <StatCard
            key={item.title}
            item={item}
            loading={loading}
          />
        ))}
      </section>

      {/* MAIN CONTENT */}
      <section className="content">

        {/* LEFT WORKSPACE */}
        <div className="dashboard-left-column">

          <section id="recent-issues" className="dashboard-section">
            <RecentIssues
              issues={dashboard?.recentIssues || []}
              loading={loading}
              investigating={investigating}
              rcaLoading={rcaLoading}
              onInvestigate={investigateIssue}
            />
          </section>

          <section id="change-impact" className="dashboard-section">
            <ChangeImpact />
          </section>

          <section id="incident-triage" className="dashboard-section">
            <IncidentTriage selectedIssue={selectedIssue} />
          </section>

          <section id="resolution-planner" className="dashboard-section">
            <ResolutionPlanner
              selectedIssue={selectedIssue}
              rcaReport={rcaReport}
              plan={resolutionPlan}
              loading={resolutionLoading}
              error={resolutionError}
              onGeneratePlan={generatePlan}
            />
          </section>

          <section id="postmortem" className="dashboard-section">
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
        <div id="investigation" className="dashboard-right-column">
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
        <span>From Incident to Insight. From Insight to Resolution.</span>
      </footer>
    </div>
  );
}

export default Dashboard;
