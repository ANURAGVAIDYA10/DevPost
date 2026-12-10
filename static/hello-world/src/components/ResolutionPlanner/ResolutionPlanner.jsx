
import React, { useEffect, useState } from "react";

import ResolutionProgress from "./ResolutionProgress";
import ResolutionStep from "./ResolutionStep";

import {
  getSavedResolutionPlan,
  getResolutionActionStatuses,
  saveResolutionActionStatus,
  checkAndCloseIncident,
} from "../../services/resolutionPlannerService";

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
  onComplete,
}) {
  const [savedPlan, setSavedPlan] = useState(null);
  const [actions, setActions] = useState([]);
  const [savingActions, setSavingActions] = useState({});
  const [activeTab, setActiveTab] = useState("plan");

  const [statusError, setStatusError] = useState("");
  const [planLoading, setPlanLoading] = useState(false);
  const [planLoadError, setPlanLoadError] = useState("");

  const [closureResult, setClosureResult] = useState(null);
  const [closureLoading, setClosureLoading] = useState(false);
  const [closureCheckAttempted, setClosureCheckAttempted] =
    useState(false);

  const issueKey = selectedIssue?.key;

  // Prefer the persisted plan because it contains closure information.
  const activePlan =
    savedPlan?.issueKey === issueKey
      ? savedPlan
      : plan?.issueKey === issueKey
        ? plan
        : null;

  // Check whether any action is currently being saved.
  const isSavingAnyAction = Object.values(savingActions).some(
    Boolean
  );

  // ==========================================
  // RESTORE SAVED RESOLUTION PLAN
  // ==========================================

  useEffect(() => {
    let active = true;

    async function restorePlan() {
      if (!issueKey) {
        setSavedPlan(null);
        setActions([]);
        setClosureResult(null);
        setClosureCheckAttempted(false);
        setPlanLoadError("");
        setPlanLoading(false);
        setActiveTab("plan");
        return;
      }

      setPlanLoading(true);
      setPlanLoadError("");
      setStatusError("");
      setClosureResult(null);
      setClosureCheckAttempted(false);
      setActions([]);
      setActiveTab("plan");

      try {
        const result = await getSavedResolutionPlan(issueKey);

        if (!result?.success) {
          throw new Error(
            result?.error ||
              "Unable to retrieve the saved resolution plan."
          );
        }

        if (!active) return;

        setSavedPlan(result.plan || null);
      } catch (err) {
        console.error(
          "IncidentIQ restore saved plan:",
          err
        );

        if (active) {
          setPlanLoadError(
            err.message ||
              "Unable to restore the saved resolution plan."
          );

          setSavedPlan(null);
        }
      } finally {
        if (active) {
          setPlanLoading(false);
        }
      }
    }

    restorePlan();

    return () => {
      active = false;
    };
  }, [issueKey]);

  // ==========================================
  // RESTORE SAVED ACTION STATUSES
  // ==========================================

  useEffect(() => {
    let active = true;

    async function loadActions() {
      if (!activePlan?.actions?.length) {
        setActions([]);
        return;
      }

      const initialActions = activePlan.actions;

      setActions(initialActions);

      const currentIssueKey =
        activePlan.issueKey || issueKey;

      if (!currentIssueKey) return;

      try {
        const actionIds = initialActions.map(
          (action) => action.id
        );

        const result = await getResolutionActionStatuses(
          currentIssueKey,
          actionIds
        );

        if (!result?.success) {
          throw new Error(
            result?.error ||
              "Unable to restore saved action statuses."
          );
        }

        if (!active) return;

        setActions((currentActions) =>
          currentActions.map((action) => ({
            ...action,
            status:
              result.statuses?.[action.id] ||
              action.status ||
              "PENDING",
          }))
        );
      } catch (err) {
        console.error(
          "IncidentIQ restore action statuses:",
          err
        );

        if (active) {
          setStatusError(
            "Could not restore saved action statuses. Please refresh and try again."
          );
        }
      }
    }

    loadActions();

    return () => {
      active = false;
    };
  }, [activePlan, issueKey]);

  // ==========================================
  // CHECK INCIDENT CLOSURE
  // ==========================================

  async function runClosureCheck() {
    if (!issueKey) return null;

    setClosureLoading(true);
    setClosureCheckAttempted(false);

    try {
      const result = await checkAndCloseIncident(issueKey);

      setClosureResult(result);

      if (!result?.success) {
        console.error(
          "IncidentIQ closure check failed:",
          result?.error
        );
      }

      // Update saved plan with returned closure record.
      if (result?.closed && result?.ticket) {
        setSavedPlan((previousPlan) => {
          if (
            !previousPlan ||
            previousPlan.issueKey !== issueKey
          ) {
            return previousPlan;
          }

          return {
            ...previousPlan,
            closedIncident: result.ticket,
          };
        });
      }

      return result;
    } catch (err) {
      console.error(
        "IncidentIQ closure check:",
        err
      );

      const failure = {
        success: false,
        closed: false,
        error:
          err.message || "Unable to check incident closure.",
      };

      setClosureResult(failure);

      return failure;
    } finally {
      setClosureLoading(false);
      setClosureCheckAttempted(true);
    }
  }

  // ==========================================
  // CHECK CLOSURE AFTER PLAN RESTORATION
  // ==========================================

  useEffect(() => {
    if (
      !issueKey ||
      savedPlan?.issueKey !== issueKey
    ) {
      return;
    }

    runClosureCheck();

    // Runs when a different incident's saved plan is restored.
  }, [issueKey, savedPlan?.issueKey]);

  // ==========================================
  // UPDATE AND SAVE ACTION STATUS
  // ==========================================

  async function updateActionStatus(actionId, newStatus) {
    const currentIssueKey =
      activePlan?.issueKey || issueKey;

    if (!currentIssueKey) {
      setStatusError(
        "Select an incident before updating an action."
      );
      return;
    }

    const currentAction = actions.find(
      (action) => action.id === actionId
    );

    if (
      !currentAction ||
      currentAction.status === newStatus
    ) {
      return;
    }

    const previousStatus = currentAction.status;

    setStatusError("");

    // Hide Retry immediately while saving an action.
    setClosureCheckAttempted(false);

    // Optimistic UI update.
    setActions((previousActions) =>
      previousActions.map((action) =>
        action.id === actionId
          ? { ...action, status: newStatus }
          : action
      )
    );

    setSavingActions((previous) => ({
      ...previous,
      [actionId]: true,
    }));

    try {
      const result = await saveResolutionActionStatus(
        currentIssueKey,
        actionId,
        newStatus
      );

      if (!result?.success) {
        throw new Error(
          result?.error || "Unable to save action status."
        );
      }

      // Update the saved plan.
      setSavedPlan((previousPlan) => {
        if (
          !previousPlan ||
          previousPlan.issueKey !== currentIssueKey
        ) {
          return previousPlan;
        }

        const updatedActions = previousPlan.actions.map(
          (action) =>
            action.id === actionId
              ? { ...action, status: newStatus }
              : action
        );

        const completed = updatedActions.filter(
          (action) => action.status === "COMPLETED"
        ).length;

        const inProgress = updatedActions.filter(
          (action) => action.status === "IN_PROGRESS"
        ).length;

        const pending = updatedActions.filter(
          (action) => action.status === "PENDING"
        ).length;

        return {
          ...previousPlan,
          actions: updatedActions,
          progress: {
            total: updatedActions.length,
            completed,
            inProgress,
            pending,
            percentage: updatedActions.length
              ? Math.round(
                  (completed / updatedActions.length) * 100
                )
              : 0,
          },
        };
      });

      // Backend automatically checks and closes the incident.
      if (result.closureCheck) {
        setClosureResult(result.closureCheck);

        if (
          result.closureCheck.closed &&
          result.closureCheck.ticket
        ) {
          setSavedPlan((previousPlan) => {
            if (
              !previousPlan ||
              previousPlan.issueKey !== currentIssueKey
            ) {
              return previousPlan;
            }

            return {
              ...previousPlan,
              closedIncident: result.closureCheck.ticket,
            };
          });
        }
      } else {
        // Fallback for older backend responses.
        await runClosureCheck();
      }
    } catch (err) {
      console.error(
        "IncidentIQ save resolution status:",
        err
      );

      // Roll back optimistic update.
      setActions((previousActions) =>
        previousActions.map((action) =>
          action.id === actionId
            ? { ...action, status: previousStatus }
            : action
        )
      );

      setClosureResult({
        success: false,
        closed: false,
        error:
          "Action status could not be saved. Please try again.",
      });

      setStatusError(
        `Could not save "${currentAction.title}". ${err.message}`
      );
    } finally {
      setSavingActions((previous) => ({
        ...previous,
        [actionId]: false,
      }));

      // The backend response has now arrived.
      // Retry can only appear after this point.
      setClosureCheckAttempted(true);
    }
  }

  // ==========================================
  // DERIVED DATA
  // ==========================================

  const hasPlan = actions.length > 0;

  // Existing manually linked resolved tickets.
  const existingResolvedTickets = actions
    .filter((action) => action.resolvedTicket)
    .map((action) => ({
      ...action.resolvedTicket,
      actionId: action.id,
      actionTitle: action.title,
    }));

  // Automatically closed incident.
  const closedIncident =
    closureResult?.closed
      ? closureResult.ticket
      : savedPlan?.issueKey === issueKey
        ? savedPlan?.closedIncident || null
        : activePlan?.issueKey === issueKey
          ? activePlan?.closedIncident || null
          : null;

  // Combine manually linked tickets and closed incident.
  const resolvedTickets = [
    ...existingResolvedTickets,
    ...(closedIncident
      ? [
          {
            ...closedIncident,
            actionId: "incident-closure",
            actionTitle: "Resolution Plan Completed",
          },
        ]
      : []),
  ].filter(
    (ticket, index, array) =>
      ticket.key &&
      array.findIndex(
        (item) => item.key === ticket.key
      ) === index
  );

  const resolvedTicketCount = resolvedTickets.length;

  const completedActionCount = actions.filter(
    (action) => action.status === "COMPLETED"
  ).length;

  const progressPercentage = actions.length
    ? Math.round(
        (completedActionCount / actions.length) * 100
      )
    : 0;

  const allActionsCompleted =
    actions.length > 0 &&
    completedActionCount === actions.length;
    // ==========================================
// NOTIFY WORKFLOW WHEN RESOLUTION IS COMPLETE
// ==========================================

useEffect(() => {
  if (
    !issueKey ||
    !hasPlan ||
    !allActionsCompleted ||
    isSavingAnyAction
  ) {
    return;
  }

  onComplete?.({
    issueKey,
    completed: true,
    completedActions: completedActionCount,
    totalActions: actions.length,
  });

}, [
  issueKey,
  hasPlan,
  allActionsCompleted,
  isSavingAnyAction,
  completedActionCount,
  actions.length,
  onComplete,
]);

  const incidentResolved =
    Boolean(closureResult?.closed) ||
    Boolean(
      savedPlan?.issueKey === issueKey &&
      savedPlan?.closedIncident?.closedByResolutionPlanner
    );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="resolution-planner panel">

      {/* Header */}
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

        <span className="resolution-planner-icon">
          ✦
        </span>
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
          {/* Selected incident */}
          <div className="resolution-selected-incident">
            <div>
              <span>Selected incident</span>
              <strong>{selectedIssue.key}</strong>
            </div>

            <p>{selectedIssue.summary}</p>
          </div>

          {planLoading && !activePlan && (
            <div className="resolution-loading">
              Restoring your saved resolution plan...
            </div>
          )}

          {planLoadError && (
            <div className="resolution-error" role="alert">
              <strong>Could not restore resolution plan</strong>
              <p>{planLoadError}</p>
            </div>
          )}

          {!planLoading && !activePlan && !rcaReport && (
            <div className="resolution-empty">
              <span>🔍</span>
              <h4>Root Cause Analysis required</h4>
              <p>
                Run Root Cause Analysis in the investigation panel
                before generating a resolution plan.
              </p>
            </div>
          )}

          {!planLoading && !activePlan && rcaReport && (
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
                disabled={loading || planLoading}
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

          {statusError && (
            <div className="resolution-error" role="alert">
              <strong>Action issue</strong>
              <p>{statusError}</p>
            </div>
          )}

          {loading && (
            <div className="resolution-loading">
              Generating recommended resolution actions...
            </div>
          )}

          {activePlan && (
            <>
              {/* Plan heading */}
              <div className="resolution-plan-heading">
                <div>
                  <h4>{activePlan.title}</h4>
                  <p>{activePlan.summary}</p>
                </div>

                <span className="resolution-plan-status">
                  Saved Plan
                </span>
              </div>

              {/* Tabs */}
              <div className="resolution-tabs">
                <button
                  type="button"
                  className={
                    activeTab === "plan" ? "active" : ""
                  }
                  onClick={() => setActiveTab("plan")}
                >
                  <i className="fa-solid fa-list-check" />
                  Resolution Plan
                </button>

                <button
                  type="button"
                  className={
                    activeTab === "tickets" ? "active" : ""
                  }
                  onClick={() => setActiveTab("tickets")}
                >
                  <i className="fa-solid fa-ticket" />
                  Resolved Tickets
                  <span>{resolvedTicketCount}</span>
                </button>
              </div>

              {/* Plan completion summary */}
              <div className="resolution-closure-status">
                <div>
                  <strong>
                    {closureLoading
                      ? "Checking incident closure..."
                      : incidentResolved
                        ? "Incident resolved"
                        : isSavingAnyAction
                          ? "Saving resolution action..."
                          : "Resolution progress"}
                  </strong>

                  <p>
                    {completedActionCount} of {actions.length} actions completed
                    {" · "}
                    {progressPercentage}%
                  </p>
                </div>

                <div className="resolution-closure-progress">
                  <div
                    style={{
                      width: `${progressPercentage}%`,
                    }}
                  />
                </div>

                {/* Successful closure */}
                {incidentResolved && (
                  <span className="resolution-closure-success">
                    ✓{" "}
                    {closureResult?.message ||
                      savedPlan?.closedIncident?.key
                        ? `${issueKey} has a completed Resolution Plan and is recorded as resolved.`
                        : "Incident is resolved."}
                  </span>
                )}

                {/* Closure reason */}
                {closureResult?.reason &&
                  !closureResult.closed && (
                    <span className="resolution-closure-message">
                      {closureResult.reason}
                    </span>
                  )}

                {/* Closure error */}
                {closureResult?.error && (
                  <span className="resolution-ticket-error">
                    {closureResult.error}
                  </span>
                )}

                {/* Retry appears only after the save/check finishes */}
                {closureCheckAttempted &&
                  allActionsCompleted &&
                  !incidentResolved &&
                  !closureLoading &&
                  !isSavingAnyAction && (
                    <button
                      type="button"
                      onClick={runClosureCheck}
                      className="resolution-closure-retry"
                    >
                      Retry incident closure
                    </button>
                  )}
              </div>

              {/* Resolution Plan tab */}
              {activeTab === "plan" && (
                <>
                  {hasPlan ? (
                    <>
                      <ResolutionProgress actions={actions} />

                      <div className="resolution-action-groups">
                        {ACTION_GROUPS.map((group) => {
                          const groupActions = actions.filter(
                            (action) => action.type === group.key
                          );

                          if (groupActions.length === 0) {
                            return null;
                          }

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
                                <div key={action.id}>
                                  <ResolutionStep
                                    action={action}
                                    onStatusChange={updateActionStatus}
                                  />

                                  {savingActions[action.id] && (
                                    <div className="resolution-saving-status">
                                      <i className="fa-solid fa-spinner fa-spin" />
                                      Saving status...
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="resolution-empty">
                      <span>📋</span>
                      <h4>No actions in this plan</h4>
                      <p>
                        Generate a resolution plan to see recommended actions.
                      </p>
                    </div>
                  )}

                  <div className="resolution-plan-footer">
                    <span>
                      Plan generated:{" "}
                      {activePlan.generatedAt
                        ? new Date(
                            activePlan.generatedAt
                          ).toLocaleString()
                        : "Unknown"}
                    </span>

                    <button
                      className="resolution-regenerate-button"
                      onClick={onGeneratePlan}
                      disabled={loading || !rcaReport}
                      title={
                        !rcaReport
                          ? "Run RCA again before regenerating this plan."
                          : "Generate a fresh resolution plan"
                      }
                    >
                      Regenerate Plan
                    </button>
                  </div>
                </>
              )}

              {/* Resolved Tickets tab */}
              {activeTab === "tickets" && (
                <section className="resolution-resolved-section">
                  <div className="resolution-resolved-header">
                    <div>
                      <span className="resolution-planner-eyebrow">
                        OUTCOME TRACKING
                      </span>

                      <h4>Resolved Tickets</h4>

                      <p>
                        Automatically closed incidents and previously
                        linked resolved Jira tickets.
                      </p>
                    </div>

                    <div className="resolution-resolved-count">
                      <strong>{resolvedTicketCount}</strong>
                      <span>Resolved tickets</span>
                    </div>
                  </div>

                  {resolvedTicketCount === 0 ? (
                    <div className="resolution-resolved-empty">
                      <span>✓</span>

                      <div>
                        <strong>No resolved incidents yet</strong>

                        <p>
                          Incidents will appear here after all resolution
                          actions are completed and the incident is
                          successfully closed.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="resolution-resolved-list">
                      {resolvedTickets.map((ticket) => (
                        <div
                          className="resolution-resolved-ticket"
                          key={ticket.key}
                        >
                          <div className="resolution-resolved-ticket-top">
                            <strong>{ticket.key}</strong>

                            <span>
                              <i className="fa-solid fa-circle-check" />
                              Resolved
                            </span>
                          </div>

                          <p>{ticket.summary}</p>

                          <div className="resolution-resolved-ticket-meta">
                            <span>
                              Linked action: {ticket.actionTitle}
                            </span>

                            <span>
                              Status: {ticket.status}
                            </span>

                            {ticket.resolution && (
                              <span>
                                Resolution: {ticket.resolution}
                              </span>
                            )}

                            {ticket.resolutionDate && (
                              <span>
                                Resolved:{" "}
                                {new Date(
                                  ticket.resolutionDate
                                ).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}

export default ResolutionPlanner;
