
import React, { useEffect, useState } from "react";
import PostmortemSection from "./PostmortemSection";
import "./postmortem.css";

// ==========================================
// SAFE VALUE FORMATTING
// ==========================================

function displayValue(value, fallback = "Not available") {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
}

// ==========================================
// EVIDENCE LIST
// ==========================================

function EvidenceList({
  items = [],
  emptyMessage = "No evidence available.",
}) {
  if (!Array.isArray(items) || items.length === 0) {
    return <p>{emptyMessage}</p>;
  }

  return (
    <ul className="postmortem-evidence-list">
      {items.map((item, index) => (
        <li key={index}>{displayValue(item)}</li>
      ))}
    </ul>
  );
}

// ==========================================
// INCIDENT TIMELINE
// ==========================================

function IncidentTimeline({ events = [] }) {
  if (!events.length) {
    return <p>No timeline events available.</p>;
  }

  return (
    <div className="postmortem-timeline">
      {events.map((event, index) => (
        <div
          className="postmortem-timeline-item"
          key={`${event.issueKey || "incident"}-${event.timestamp || index}-${index}`}
        >
          <strong>{displayValue(event.title)}</strong>

          <p>{displayValue(event.description, "")}</p>

          <small>
            {displayValue(event.issueKey)} ·{" "}
            {displayValue(event.author)} ·{" "}
            {event.timestamp
              ? new Date(event.timestamp).toLocaleString()
              : "Unknown time"}
          </small>
        </div>
      ))}
    </div>
  );
}

// ==========================================
// ROOT CAUSE ANALYSIS
// ==========================================

function RootCauseAnalysis({ rootCause = {} }) {
  const hypotheses = Array.isArray(rootCause.hypotheses)
    ? rootCause.hypotheses
    : [];

  const confirmed = Array.isArray(rootCause.confirmed)
    ? rootCause.confirmed
    : [];

  return (
    <>
      <div className="postmortem-conclusion">
        <p>
          <strong>Conclusion:</strong>{" "}
          {displayValue(rootCause.conclusion)}
        </p>

        <p>
          {displayValue(
            rootCause.conclusionMessage,
            "No additional conclusion details available."
          )}
        </p>
      </div>

      {confirmed.length > 0 && (
        <>
          <h4>Confirmed Findings</h4>

          {confirmed.map((item, index) => (
            <div className="postmortem-item" key={index}>
              <strong>{displayValue(item.title)}</strong>

              <EvidenceList
                items={item.evidence || []}
                emptyMessage="No supporting evidence recorded."
              />
            </div>
          ))}
        </>
      )}

      <h4>Root Cause Hypotheses</h4>

      {hypotheses.length === 0 ? (
        <p>No root cause hypotheses available.</p>
      ) : (
        hypotheses.map((item, index) => (
          <div className="postmortem-item" key={index}>
            <strong>{displayValue(item.title)}</strong>

            <p>
              Classification:{" "}
              {displayValue(item.classification)}
            </p>

            <strong>Supporting Evidence</strong>

            <EvidenceList
              items={item.supportingEvidence || []}
              emptyMessage="No supporting evidence available."
            />

            <strong>Missing Evidence</strong>

            <EvidenceList
              items={item.missingEvidence || []}
              emptyMessage="No missing evidence recorded."
            />
          </div>
        ))
      )}
    </>
  );
}

// ==========================================
// RESOLUTION ACTIONS
// ==========================================

function ResolutionActions({ resolution = {} }) {
  const completedActions = resolution.completedActions || [];
  const pendingActions = resolution.pendingActions || [];

  if (
    completedActions.length === 0 &&
    pendingActions.length === 0
  ) {
    return (
      <p>
        {displayValue(
          resolution.message,
          "No resolution actions available. Generate a resolution plan first."
        )}
      </p>
    );
  }

  return (
    <>
      {completedActions.length > 0 && (
        <>
          <h4>Completed Actions</h4>

          {completedActions.map((action, index) => (
            <div className="postmortem-item" key={index}>
              <strong>{displayValue(action.title)}</strong>

              <p>{displayValue(action.description, "")}</p>

              <small>
                <span className="postmortem-completed">
                  Completed
                </span>
              </small>
            </div>
          ))}
        </>
      )}

      {pendingActions.length > 0 && (
        <>
          <h4>Pending Actions</h4>

          {pendingActions.map((action, index) => (
            <div className="postmortem-item" key={index}>
              <strong>{displayValue(action.title)}</strong>

              <p>
                Status: {displayValue(action.status)}
              </p>
            </div>
          ))}
        </>
      )}
    </>
  );
}

// ==========================================
// PREVENTIVE ACTIONS
// ==========================================

function PreventiveActions({ actions = [] }) {
  if (!actions.length) {
    return (
      <p>
        No preventive actions available. Generate a resolution
        plan to populate recommended actions.
      </p>
    );
  }

  return (
    <>
      {actions.map((action, index) => (
        <div className="postmortem-item" key={index}>
          <strong>{displayValue(action.title)}</strong>

          <p>{displayValue(action.description, "")}</p>

          <small>
            Priority: {displayValue(action.priority)} ·{" "}
            Status: {displayValue(action.status)}
          </small>
        </div>
      ))}
    </>
  );
}

// ==========================================
// MAIN POSTMORTEM COMPONENT
// ==========================================

export default function Postmortem({
  selectedIssue,
  report,
  loading,
  error,
  onGenerate,
  onComplete,
}) {
  const [reviewed, setReviewed] = useState(false);

  const issueKey = selectedIssue?.key || selectedIssue?.issueKey;
  const data = report?.report;
  const hasReport = Boolean(data);

  // Reset review state when the incident or report changes.
  useEffect(() => {
    setReviewed(false);
  }, [issueKey, report]);

  // ==========================================
  // MARK POSTMORTEM AS REVIEWED
  // ==========================================

  function handleMarkReviewed() {
    if (!issueKey || !hasReport || reviewed) {
      return;
    }

    setReviewed(true);

    onComplete?.({
      issueKey,
      completed: true,
      reviewed: true,
    });
  }

  if (!selectedIssue) {
    return (
      <div className="postmortem panel">
        <h2>Incident Postmortem</h2>
        <p>Select an incident to generate its postmortem.</p>
      </div>
    );
  }

  return (
    <div className="postmortem panel">

      {/* HEADER */}

      <div className="postmortem-header">
        <div>
          <h2>Incident Postmortem</h2>

          <p>
            Generate an evidence-based incident review.
          </p>
        </div>

        <div className="postmortem-header-actions">
          <button
            className="postmortem-generate-btn"
            onClick={onGenerate}
            disabled={loading}
          >
            {loading
              ? "Generating..."
              : hasReport
                ? "Regenerate Report"
                : "Generate Postmortem"}
          </button>

          {hasReport && (
            <button
              className="postmortem-export-btn"
              onClick={() => window.print()}
            >
              <span>↓</span> Export PDF
            </button>
          )}
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="postmortem-error">
          {displayValue(error)}
        </div>
      )}

      {/* LOADING */}

      {loading && (
        <p>
          Collecting incident evidence and preparing report...
        </p>
      )}

      {/* EMPTY STATE */}

      {!hasReport && !loading && !error && (
        <div className="postmortem-empty">
          <h3>Ready to generate</h3>

          <p>
            Your report will include the incident summary,
            timeline, root-cause findings, resolution and
            preventive actions.
          </p>
        </div>
      )}

      {/* GENERATED REPORT */}

      {hasReport && (
        <>
          <div className="postmortem-status">
            DRAFT REPORT
          </div>

          {/* 1. INCIDENT SUMMARY */}

          <PostmortemSection title="1. Incident Summary">
            <h4>
              {displayValue(data.incidentSummary?.title)}
            </h4>

            <p>
              {displayValue(data.incidentSummary?.description)}
            </p>

            <p>
              <strong>Issue:</strong>{" "}
              {displayValue(data.incidentSummary?.issueKey)}
            </p>

            <p>
              <strong>Priority:</strong>{" "}
              {displayValue(data.incidentSummary?.priority)}
            </p>

            <p>
              <strong>Status:</strong>{" "}
              {displayValue(data.incidentSummary?.status)}
            </p>

            <p>
              <strong>Issue Type:</strong>{" "}
              {displayValue(data.incidentSummary?.issueType)}
            </p>
          </PostmortemSection>

          {/* 2. BUSINESS IMPACT */}

          <PostmortemSection title="2. Business Impact">
            <p>
              {displayValue(data.impact?.description)}
            </p>

            <p>
              <strong>Linked Issues:</strong>{" "}
              {displayValue(data.impact?.linkedIssueCount, "0")}
            </p>
          </PostmortemSection>

          {/* 3. INCIDENT TIMELINE */}

          <PostmortemSection title="3. Incident Timeline">
            <IncidentTimeline
              events={data.timeline || []}
            />
          </PostmortemSection>

          {/* 4. ROOT CAUSE ANALYSIS */}

          <PostmortemSection title="4. Root Cause Analysis">
            <RootCauseAnalysis
              rootCause={data.rootCause || {}}
            />
          </PostmortemSection>

          {/* 5. RESOLUTION ACTIONS */}

          <PostmortemSection title="5. Resolution Actions">
            <ResolutionActions
              resolution={data.resolution || {}}
            />
          </PostmortemSection>

          {/* 6. LESSONS LEARNED */}

          <PostmortemSection title="6. Lessons Learned">
            {data.lessonsLearned?.length > 0 ? (
              <ul>
                {data.lessonsLearned.map((item, index) => (
                  <li key={index}>
                    {displayValue(item)}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No lessons learned have been recorded.</p>
            )}
          </PostmortemSection>

          {/* 7. PREVENTIVE ACTIONS */}

          <PostmortemSection title="7. Preventive Actions">
            <PreventiveActions
              actions={data.preventiveActions || []}
            />
          </PostmortemSection>

          {/* REPORT METADATA */}

          <div className="postmortem-metadata">
            <small>
              Generated:{" "}
              {data.metadata?.generatedAt
                ? new Date(
                    data.metadata.generatedAt
                  ).toLocaleString()
                : "Unknown"}
            </small>

            <small>
              Timeline Events:{" "}
              {displayValue(
                data.metadata?.timelineEventCount,
                "0"
              )}
            </small>

            <small>
              Knowledge Documents:{" "}
              {displayValue(
                data.metadata?.evidenceDocumentCount,
                "0"
              )}
            </small>
          </div>

          {/* REVIEW CONFIRMATION */}

          <div className="postmortem-review-actions">
            {reviewed ? (
              <span className="postmortem-reviewed">
                ✓ Postmortem Reviewed
              </span>
            ) : (
              <button
                type="button"
                className="postmortem-review-btn"
                onClick={handleMarkReviewed}
              >
                Mark as Reviewed
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
