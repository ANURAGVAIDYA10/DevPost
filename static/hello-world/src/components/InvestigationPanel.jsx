
import React from "react";

import LinkedIssueCard from "./LinkedIssueCard";
import IncidentTimeline from "./Timeline/IncidentTimeline";
import RCAReport from "./RCA/RCAReport";
import SimilarIncidents from "./SimilarIncidents/SimilarIncidents";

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
  return (
    <div className="panel">
      <h3>AI Investigation</h3>

      {!selectedIssue && (
        <div className="ai-box">
          <span>✦</span>

          <h4>Incident intelligence</h4>

          <p>
            Select Investigate on an incident to discover
            related engineering issues, historical incidents,
            and supporting evidence.
          </p>

          <span className="coming-soon">
            Incident intelligence engine
          </span>
        </div>
      )}

      {selectedIssue && (
        <div className="investigation-results">

          {/* INCIDENT OVERVIEW */}

          <h4>
            Investigation: {selectedIssue.key}
          </h4>

          <p>{selectedIssue.summary}</p>

          {/* INVESTIGATION LOADING */}

          {investigating && (
            <p>Discovering incident intelligence...</p>
          )}

          {/* INVESTIGATION ERROR */}

          {investigationError && (
            <div className="investigation-error">
              <strong>Investigation failed</strong>
              <p>{investigationError}</p>
            </div>
          )}

          {/* INVESTIGATION RESULTS */}

          {investigation && (
            <>
              {/* LINKED ENGINEERING ISSUES */}

              <div className="investigation-section">
                <h4>Related Engineering Issues</h4>

                <p>
                  <strong>Related issues found:</strong>{" "}
                  {investigation.total}
                </p>

                {investigation.linkedIssues?.length > 0 ? (
                  <div className="linked-issues">
                    {investigation.linkedIssues.map(
                      (linkedIssue) => (
                        <LinkedIssueCard
                          key={`${linkedIssue.key}-${linkedIssue.linkType}`}
                          issue={linkedIssue}
                        />
                      )
                    )}
                  </div>
                ) : (
                  <p>
                    No linked issues found for this incident.
                  </p>
                )}
              </div>

              {/* INCIDENT TIMELINE */}

              <IncidentTimeline
                timeline={timeline}
                loading={timelineLoading}
                error={timelineError}
                onRefresh={() =>
                  onRefreshTimeline(selectedIssue.key)
                }
              />

              {/* SIMILAR INCIDENT INTELLIGENCE */}

              <SimilarIncidents
                data={similarIncidents}
                loading={similarLoading}
                error={similarError}
                onRefresh={() =>
                  onRefreshSimilar(selectedIssue.key)
                }
              />

              {/* RCA BUTTON */}

              <div className="rca-action">
                <button
                  className="investigate-button"
                  onClick={() => onRunRCA(selectedIssue.key)}
                  disabled={rcaLoading || investigating}
                >
                  {rcaLoading
                    ? "Analyzing Evidence..."
                    : "✦ Run Root Cause Analysis"}
                </button>
              </div>
            </>
          )}

          {/* RCA ERROR */}

          {rcaError && (
            <div className="investigation-error">
              <strong>RCA failed</strong>
              <p>{rcaError}</p>
            </div>
          )}

          {/* RCA LOADING */}

          {rcaLoading && (
            <div className="rca-loading">
              <span>✦</span>

              <p>
                Collecting Jira and Confluence evidence...
              </p>

              <p>
                Evaluating possible root causes...
              </p>
            </div>
          )}

          {/* RCA REPORT */}

          {rcaReport && (
            <RCAReport report={rcaReport} />
          )}

        </div>
      )}
    </div>
  );
}

export default InvestigationPanel;
