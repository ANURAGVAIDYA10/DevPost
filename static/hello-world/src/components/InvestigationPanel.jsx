
import React, { useEffect, useState } from "react";

import LinkedIssueCard from "./LinkedIssueCard";
import IncidentTimeline from "./Timeline/IncidentTimeline";
import RCAReport from "./RCA/RCAReport";
import SimilarIncidents from "./SimilarIncidents/SimilarIncidents";

import "../styles/investigation.css";

const tabs = [
  { id: "related", label: "Related Issues", icon: "fa-link" },
  { id: "timeline", label: "Timeline", icon: "fa-clock" },
  { id: "similar", label: "Similar Incidents", icon: "fa-layer-group" },
  { id: "rca", label: "Root Cause Analysis", icon: "fa-brain" },
];

function InvestigationPanel({
  selectedIssue,
  investigating,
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

  onRunRCA,
  onRefreshTimeline,
  onRefreshSimilar,
}) {
  const [activeTab, setActiveTab] = useState("related");

  useEffect(() => {
    setActiveTab("related");
  }, [selectedIssue?.key]);

  if (!selectedIssue) {
    return (
      <div className="investigation-workspace">
        <div className="investigation-empty-state">
          <div className="investigation-empty-icon">
            <i className="fa-solid fa-magnifying-glass-chart" />
          </div>

          <h3>AI Investigation</h3>

          <p>
            Select an incident from Recent Issues to explore
            engineering connections, event history, similar incidents
            and root cause analysis.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="investigation-workspace">

      {/* HEADER */}

      <div className="investigation-workspace-header">
        <div>
          <span className="investigation-label">
            AI POWERED INCIDENT INTELLIGENCE
          </span>

          <h3>
            <i className="fa-solid fa-brain" />
            AI Investigation
          </h3>

          <p>
            Investigate the incident using connected Jira and
            Confluence evidence.
          </p>
        </div>

        <span className="investigation-status">
          <i className="fa-solid fa-circle-check" />
          Incident Selected
        </span>
      </div>

      {/* INCIDENT OVERVIEW */}

      <div className="investigation-incident-overview">
        <div>
          <span className="investigation-label">
            SELECTED INCIDENT
          </span>

          <h4>{selectedIssue.key}</h4>

          <p>{selectedIssue.summary}</p>
        </div>

        <div className="investigation-issue-icon">
          <i className="fa-solid fa-triangle-exclamation" />
        </div>
      </div>

      {/* INVESTIGATION STATUS */}

      {investigating && (
        <div className="investigation-progress">
          <span className="loading-indicator" />
          Discovering incident intelligence...
        </div>
      )}

      {investigationError && (
        <div className="investigation-error">
          <strong>Investigation failed</strong>
          <p>{investigationError}</p>
        </div>
      )}

      {/* INVESTIGATION RESULTS */}

      {investigation && (
        <>

          {/* METRICS */}

          <div className="investigation-metrics">

            <div className="investigation-metric">
              <span>Related engineering issues</span>
              <strong>{investigation.total ?? 0}</strong>
            </div>

            <div className="investigation-metric">
              <span>Similar incidents</span>
              <strong>
                {similarIncidents?.total ??
                  similarIncidents?.incidents?.length ??
                  similarIncidents?.length ??
                  0}
              </strong>
            </div>

            <div className="investigation-metric">
              <span>RCA status</span>
              <strong className={rcaReport ? "metric-complete" : ""}>
                {rcaReport ? "Generated" : "Pending"}
              </strong>
            </div>

          </div>

          {/* INTERACTIVE TABS */}

          <div className="investigation-tabs" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`investigation-tab-${tab.id}`}
                className={
                  activeTab === tab.id
                    ? "investigation-tab active"
                    : "investigation-tab"
                }
                onClick={() => setActiveTab(tab.id)}
              >
                <i className={`fa-solid ${tab.icon}`} />

                <span>{tab.label}</span>

                {tab.id === "rca" && rcaReport && (
                  <i className="fa-solid fa-circle-check tab-check" />
                )}
              </button>
            ))}
          </div>

          {/* TAB CONTENT */}

          <div className="investigation-tab-content">

            {/* RELATED ISSUES */}

            {activeTab === "related" && (
              <section
                id="investigation-tab-related"
                className="investigation-card"
                role="tabpanel"
              >
                <div className="investigation-card-header">
                  <div>
                    <span className="investigation-label">
                      ENGINEERING CONNECTIONS
                    </span>

                    <h4>Related Engineering Issues</h4>

                    <p>
                      Jira issues connected to this incident.
                    </p>
                  </div>

                  <span className="investigation-count">
                    {investigation.total ?? 0} found
                  </span>
                </div>

                {investigation.linkedIssues?.length > 0 ? (
                  <div className="linked-issues">
                    {investigation.linkedIssues.map((issue) => (
                      <LinkedIssueCard
                        key={`${issue.key}-${issue.linkType}`}
                        issue={issue}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="investigation-no-data">
                    No linked engineering issues found.
                  </div>
                )}
              </section>
            )}

            {/* TIMELINE */}

            {activeTab === "timeline" && (
              <section
                id="investigation-tab-timeline"
                className="investigation-card"
                role="tabpanel"
              >
                <div className="investigation-card-header">
                  <div>
                    <span className="investigation-label">
                      EVENT HISTORY
                    </span>

                    <h4>Incident Timeline</h4>

                    <p>
                      Review the chronological history of this incident.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="investigation-refresh-button"
                    onClick={() => onRefreshTimeline(selectedIssue.key)}
                    disabled={timelineLoading}
                  >
                    <i className="fa-solid fa-rotate" />
                    {timelineLoading ? "Refreshing..." : "Refresh"}
                  </button>
                </div>

                <IncidentTimeline
                  timeline={timeline}
                  loading={timelineLoading}
                  error={timelineError}
                  onRefresh={() => onRefreshTimeline(selectedIssue.key)}
                />
              </section>
            )}

            {/* SIMILAR INCIDENTS */}

            {activeTab === "similar" && (
              <section
                id="investigation-tab-similar"
                className="investigation-card"
                role="tabpanel"
              >
                <div className="investigation-card-header">
                  <div>
                    <span className="investigation-label">
                      HISTORICAL INTELLIGENCE
                    </span>

                    <h4>Similar Incident Intelligence</h4>

                    <p>
                      Compare this incident with previously identified
                      incidents.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="investigation-refresh-button"
                    onClick={() => onRefreshSimilar(selectedIssue.key)}
                    disabled={similarLoading}
                  >
                    <i className="fa-solid fa-rotate" />
                    {similarLoading ? "Refreshing..." : "Refresh"}
                  </button>
                </div>

                <SimilarIncidents
                  data={similarIncidents}
                  loading={similarLoading}
                  error={similarError}
                  onRefresh={() => onRefreshSimilar(selectedIssue.key)}
                />
              </section>
            )}

            {/* RCA */}

            {activeTab === "rca" && (
              <section
                id="investigation-tab-rca"
                className="investigation-card"
                role="tabpanel"
              >
                <div className="investigation-card-header">
                  <div>
                    <span className="investigation-label">
                      ROOT CAUSE INVESTIGATION
                    </span>

                    <h4>Root Cause Analysis</h4>

                    <p>
                      Evidence-based findings and potential causes.
                    </p>
                  </div>
                </div>

                {!rcaReport && !rcaLoading && (
                  <div className="investigation-rca-empty">
                    <i className="fa-solid fa-wand-magic-sparkles" />

                    <h4>Generate your RCA report</h4>

                    <p>
                      Analyze available Jira and Confluence evidence
                      to identify possible root causes.
                    </p>

                    <button
                      type="button"
                      className="investigate-button"
                      onClick={() => onRunRCA(selectedIssue.key)}
                      disabled={investigating}
                    >
                      Run Root Cause Analysis
                    </button>
                  </div>
                )}

                {rcaLoading && (
                  <div className="rca-loading">
                    <span>✦</span>
                    <h4>Analyzing incident evidence</h4>
                    <p>Collecting Jira and Confluence evidence...</p>
                    <p>Evaluating possible root causes...</p>
                  </div>
                )}

                {rcaError && (
                  <div className="investigation-error">
                    <strong>RCA failed</strong>
                    <p>{rcaError}</p>
                  </div>
                )}

                {rcaReport && (
                  <>
                    <div className="investigation-rca-actions">
                      <span className="investigation-status">
                        <i className="fa-solid fa-circle-check" />
                        Report Generated
                      </span>

                      <button
                        type="button"
                        className="investigation-refresh-button"
                        onClick={() => onRunRCA(selectedIssue.key)}
                        disabled={rcaLoading}
                      >
                        Regenerate RCA
                      </button>
                    </div>

                    <RCAReport report={rcaReport} />
                  </>
                )}
              </section>
            )}

          </div>

          {/* RCA SHORTCUT */}

          {activeTab !== "rca" && (
            <div className="investigation-bottom-action">
              <div>
                <strong>
                  {rcaReport
                    ? "Root Cause Analysis is ready"
                    : "Ready to identify the root cause?"}
                </strong>

                <p>
                  {rcaReport
                    ? "Review or regenerate the RCA report."
                    : "Run an evidence-based analysis of this incident."}
                </p>
              </div>

              <button
                type="button"
                className="investigate-button"
                onClick={() => {
                  setActiveTab("rca");

                  if (!rcaReport && !rcaLoading) {
                    onRunRCA(selectedIssue.key);
                  }
                }}
                disabled={rcaLoading || investigating}
              >
                <i className="fa-solid fa-wand-magic-sparkles" />

                {rcaLoading
                  ? "Analyzing..."
                  : "View Root Cause Analysis"}
              </button>
            </div>
          )}

        </>
      )}

    </div>
  );
}

export default InvestigationPanel;
