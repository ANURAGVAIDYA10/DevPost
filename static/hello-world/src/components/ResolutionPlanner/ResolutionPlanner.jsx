
import React, { useState } from "react";

import ResolutionProgress from "./ResolutionProgress";
import ResolutionStep from "./ResolutionStep";

const ACTION_GROUPS = [
  {
    key: "INVESTIGATION",
    title: "Investigation Actions",
    description: "Collect and verify incident evidence.",
  },
  {
    key: "REMEDIATION",
    title: "Remediation Actions",
    description: "Corrective actions requiring human approval.",
  },
  {
    key: "VALIDATION",
    title: "Validation Actions",
    description: "Verify that the service has recovered.",
  },
  {
    key: "DOCUMENTATION",
    title: "Documentation Actions",
    description: "Record the incident findings and resolution.",
  },
];

function ResolutionPlanner({
  selectedIssue,
  rcaReport,
  onGeneratePlan,
  plan,
  loading,
  error,
}) {
  const [actions, setActions] = useState([]);

  // Sync actions when a new plan is generated.
  React.useEffect(() => {
    setActions(plan?.actions || []);
  }, [plan]);

  function updateActionStatus(actionId, newStatus) {
    setActions((previousActions) =>
      previousActions.map((action) =>
        action.id === actionId
          ? { ...action, status: newStatus }
          : action
      )
    );
  }

  const hasPlan = actions.length > 0;

  return (
    <section className="resolution-planner panel">
      <div className="resolution-planner-header">
        <div>
          <span className="resolution-planner-eyebrow">
            INCIDENT RESPONSE WORKSPACE
          </span>

          <h3>Resolution Planner</h3>

          <p>
            Turn investigation findings into actionable resolution steps.
          </p>
        </div>

        <span className="resolution-planner-icon">✦</span>
      </div>

      {!selectedIssue && (
        <div className="resolution-empty">
          <span>📋</span>
          <h4>No incident selected</h4>
          <p>
            Select an incident and investigate it to prepare a resolution plan.
          </p>
        </div>
      )}

      {selectedIssue && (
        <>
          <div className="resolution-selected-incident">
            <div>
              <span>Selected incident</span>
              <strong>{selectedIssue.key}</strong>
            </div>

            <p>{selectedIssue.summary}</p>
          </div>

          {!rcaReport && (
            <div className="resolution-empty">
              <span>🔍</span>
              <h4>Root Cause Analysis required</h4>
              <p>
                Run Root Cause Analysis in the investigation panel
                before generating a resolution plan.
              </p>
            </div>
          )}

          {rcaReport && !hasPlan && (
            <div className="resolution-generate">
              <span>✦</span>

              <h4>Generate an actionable resolution plan</h4>

              <p>
                Use the available RCA hypotheses, supporting evidence
                and missing evidence to recommend the next steps.
              </p>

              <button
                className="resolution-generate-button"
                onClick={onGeneratePlan}
                disabled={loading}
              >
                {loading
                  ? "Generating Resolution Plan..."
                  : "✦ Generate Resolution Plan"}
              </button>
            </div>
          )}

          {error && (
            <div className="resolution-error">
              <strong>Plan generation failed</strong>
              <p>{error}</p>
            </div>
          )}

          {loading && (
            <div className="resolution-loading">
              Generating recommended resolution actions...
            </div>
          )}

          {hasPlan && (
            <>
              <div className="resolution-plan-heading">
                <div>
                  <h4>{plan.title}</h4>
                  <p>{plan.summary}</p>
                </div>

                <span className="resolution-plan-status">
                  Recommendations
                </span>
              </div>

              <ResolutionProgress actions={actions} />

              <div className="resolution-action-groups">
                {ACTION_GROUPS.map((group) => {
                  const groupActions = actions.filter(
                    (action) => action.type === group.key
                  );

                  if (groupActions.length === 0) return null;

                  return (
                    <div
                      className="resolution-action-group"
                      key={group.key}
                    >
                      <div className="resolution-group-heading">
                        <h4>{group.title}</h4>
                        <p>{group.description}</p>
                      </div>

                      {groupActions.map((action) => (
                        <ResolutionStep
                          key={action.id}
                          action={action}
                          onStatusChange={updateActionStatus}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>

              <div className="resolution-plan-footer">
                <span>
                  Plan generated:{" "}
                  {plan.generatedAt
                    ? new Date(plan.generatedAt).toLocaleString()
                    : "Unknown"}
                </span>

                <button
                  className="resolution-regenerate-button"
                  onClick={onGeneratePlan}
                  disabled={loading}
                >
                  Regenerate Plan
                </button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

export default ResolutionPlanner;
