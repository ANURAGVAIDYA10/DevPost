
import api, { route } from "@forge/api";
import { kvs } from "@forge/kvs";
import { buildResolutionPlan } from "../resolution-planner/planBuilder";
import { validateResolutionPlanRequest } from "../resolution-planner/planValidator";

const VALID_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "BLOCKED",
];

const RESOLVED_INCIDENTS_INDEX_KEY =
  "incidentiq:resolution-planner:resolved-incidents";

// ==========================================
// VALIDATION
// ==========================================

function validateIssueKey(issueKey) {
  if (
    typeof issueKey !== "string" ||
    !/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)
  ) {
    throw new Error("A valid Jira issue key is required.");
  }
}

function validateActionId(actionId) {
  if (
    typeof actionId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(actionId)
  ) {
    throw new Error("A valid resolution action ID is required.");
  }
}

// ==========================================
// STORAGE KEYS
// ==========================================

function getActionStorageKey(issueKey, actionId) {
  return `incidentiq:resolution:${issueKey}:${actionId}`;
}

function getPlanStorageKey(issueKey) {
  return `incidentiq:resolution-plan:${issueKey}`;
}

// ==========================================
// PROGRESS CALCULATION
// ==========================================

function calculateProgress(actions) {
  const total = actions.length;

  const completed = actions.filter(
    (action) => action.status === "COMPLETED"
  ).length;

  const inProgress = actions.filter(
    (action) => action.status === "IN_PROGRESS"
  ).length;

  const pending = actions.filter(
    (action) => action.status === "PENDING"
  ).length;

  return {
    total,
    completed,
    inProgress,
    pending,
    percentage: total
      ? Math.round((completed / total) * 100)
      : 0,
  };
}

// ==========================================
// SAVE RESOLVED INCIDENT
// ==========================================

async function saveClosedIncident(issueKey, incident, plan) {
  const fields = incident.fields || {};
  const now = new Date().toISOString();

  const closedIncident = {
    key: incident.key || issueKey,
    summary: fields.summary || "",
    status: fields.status?.name || "Done",
    statusCategory:
      fields.status?.statusCategory?.key || "done",
    resolution: fields.resolution?.name || null,
    resolutionDate: fields.resolutiondate || now,
    closedAt: now,
    closedByResolutionPlanner: true,
  };

  const updatedPlan = {
    ...plan,
    closedIncident,
    updatedAt: now,
  };

  // Save closure information in the individual resolution plan.
  await kvs.set(
    getPlanStorageKey(issueKey),
    updatedPlan
  );

  // Retrieve the global Resolution Planner closure index.
  const existingRecords =
    (await kvs.get(RESOLVED_INCIDENTS_INDEX_KEY)) || [];

  const records = Array.isArray(existingRecords)
    ? existingRecords
    : [];

  // Prevent duplicate incident records.
  const alreadyRecorded = records.some(
    (record) => record?.key === issueKey
  );

  if (!alreadyRecorded) {
    await kvs.set(
      RESOLVED_INCIDENTS_INDEX_KEY,
      [...records, closedIncident]
    );
  }

  console.log(
    "IncidentIQ incident resolved through Resolution Planner:",
    issueKey,
    closedIncident
  );

  return closedIncident;
}

// ==========================================
// AUTOMATIC INCIDENT CLOSURE
// ==========================================

async function checkAndCloseIncident(issueKey) {
  validateIssueKey(issueKey);

  const plan = await kvs.get(
    getPlanStorageKey(issueKey)
  );

  if (
    !plan ||
    !Array.isArray(plan.actions) ||
    plan.actions.length === 0
  ) {
    return {
      success: true,
      eligible: false,
      closed: false,
      reason: "No resolution plan or actions found.",
    };
  }

  // Check completed resolution actions.
  const completedActions = plan.actions.filter(
    (action) => action.status === "COMPLETED"
  ).length;

  const allActionsCompleted =
    completedActions === plan.actions.length;

  const result = {
    success: true,
    eligible: allActionsCompleted,
    closed: false,
    totalActionCount: plan.actions.length,
    completedActionCount: completedActions,
  };

  if (!allActionsCompleted) {
    return {
      ...result,
      reason:
        "Complete all resolution actions before closing the incident.",
    };
  }

  // Retrieve the current Jira incident.
  const issueResponse = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,status,resolution,resolutiondate`
  );

  if (!issueResponse.ok) {
    throw new Error(
      `Unable to retrieve incident. Jira returned HTTP ${issueResponse.status}.`
    );
  }

  let incident = await issueResponse.json();

  // Do not count incidents already resolved independently in Jira.
  const alreadyClosed =
    incident.fields?.status?.statusCategory?.key === "done";

if (alreadyClosed) {
  // The incident is already Done, but all Resolution Plan
  // actions are completed. Record it as resolved by the plan.

  const closedIncident = await saveClosedIncident(
    issueKey,
    incident,
    plan
  );

  return {
    ...result,
    success: true,
    eligible: true,
    closed: true,
    alreadyClosed: true,
    ticket: closedIncident,
    message:
      `${issueKey} has a completed Resolution Plan and is recorded as resolved.`,
  };
}

  // Retrieve available Jira transitions.
  const transitionsResponse = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}/transitions`
  );

  if (!transitionsResponse.ok) {
    throw new Error(
      `Unable to retrieve Jira transitions. HTTP ${transitionsResponse.status}.`
    );
  }

  const transitionData = await transitionsResponse.json();

  console.log(
    "Incident current status:",
    incident.fields?.status
  );

  console.log(
    "Available Jira transitions:",
    JSON.stringify(transitionData.transitions, null, 2)
  );

  // Find a transition to a Done-category status.
  const doneTransition = (
    transitionData.transitions || []
  ).find(
    (transition) =>
      transition.to?.statusCategory?.key === "done"
  );

  if (!doneTransition) {
    return {
      ...result,
      closed: false,
      reason:
        "All resolution actions are completed, but no transition to a Done status is available. Check Jira workflow permissions and transitions.",
    };
  }

  // Execute Jira transition.
  const transitionResponse = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}/transitions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        transition: {
          id: doneTransition.id,
        },
      }),
    }
  );

  if (!transitionResponse.ok) {
    throw new Error(
      `Unable to close incident ${issueKey}. Jira returned HTTP ${transitionResponse.status}.`
    );
  }

  console.log(
    "IncidentIQ automatically closed incident:",
    issueKey
  );

  // Fetch updated incident details.
  const updatedResponse = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,status,resolution,resolutiondate`
  );

  if (!updatedResponse.ok) {
    throw new Error(
      "Incident was transitioned, but updated incident details could not be retrieved."
    );
  }

  incident = await updatedResponse.json();

  // Verify Jira actually reached Done.
  if (
    incident.fields?.status?.statusCategory?.key !== "done"
  ) {
    throw new Error(
      "Jira transition completed, but the incident is not in the Done status category."
    );
  }

  // Save only after successful transition and verification.
  const closedIncident = await saveClosedIncident(
    issueKey,
    incident,
    plan
  );

  return {
    ...result,
    success: true,
    eligible: true,
    closed: true,
    alreadyClosed: false,
    ticket: closedIncident,
    message:
      `${issueKey} was automatically closed by the Resolution Planner and added to Resolved Tickets.`,
  };
}

// ==========================================
// RESOLUTION PLANNER RESOLVERS
// ==========================================

export function registerResolutionPlannerResolvers(resolver) {

  // ==========================================
  // GENERATE AND SAVE RESOLUTION PLAN
  // ==========================================

  resolver.define("generateResolutionPlan", async (req) => {
    try {
      const issueKey = String(
        req.payload?.issueKey || ""
      ).trim();

      const rcaReport = req.payload?.rcaReport;

      validateResolutionPlanRequest(issueKey, rcaReport);

      const result = buildResolutionPlan(
        issueKey,
        rcaReport
      );

      if (!result?.success || !result?.plan) {
        throw new Error(
          "Unable to build the resolution plan."
        );
      }

      const previousPlan = await kvs.get(
        getPlanStorageKey(issueKey)
      );

      const plan = {
        ...result.plan,
        issueKey,

        actions: result.plan.actions.map((action) => {
          const previousAction =
            previousPlan?.actions?.find(
              (item) => item.id === action.id
            );

          return {
            ...action,
            status:
              previousAction?.status ||
              action.status ||
              "PENDING",

            resolvedTicket:
              previousAction?.resolvedTicket || null,
          };
        }),

        // Preserve previously saved closure information.
        closedIncident:
          previousPlan?.closedIncident || null,

        updatedAt: new Date().toISOString(),
      };

      await kvs.set(
        getPlanStorageKey(issueKey),
        plan
      );

      console.log(
        "IncidentIQ Resolution Plan saved:",
        issueKey
      );

      return {
        success: true,
        plan,
      };

    } catch (error) {
      console.error(
        "IncidentIQ Resolution Planner error:",
        error
      );

      return {
        success: false,
        error:
          error.message ||
          "Unable to generate the resolution plan.",
      };
    }
  });

  // ==========================================
  // GET SAVED RESOLUTION PLAN
  // ==========================================

  resolver.define("getSavedResolutionPlan", async (req) => {
    try {
      const issueKey = String(
        req.payload?.issueKey || ""
      ).trim();

      validateIssueKey(issueKey);

      const plan = await kvs.get(
        getPlanStorageKey(issueKey)
      );

      return {
        success: true,
        plan: plan || null,
      };

    } catch (error) {
      console.error(
        "IncidentIQ get saved plan error:",
        error
      );

      return {
        success: false,
        error:
          error.message ||
          "Unable to retrieve the saved plan.",
      };
    }
  });

  // ==========================================
  // GET RESOLUTION ACTION STATUSES
  // ==========================================

  resolver.define(
    "getResolutionActionStatuses",
    async (req) => {
      try {
        const issueKey = String(
          req.payload?.issueKey || ""
        ).trim();

        const actionIds = req.payload?.actionIds;

        validateIssueKey(issueKey);

        if (
          !Array.isArray(actionIds) ||
          actionIds.length > 100
        ) {
          throw new Error(
            "Invalid resolution action list."
          );
        }

        const statuses = {};

        for (const actionId of actionIds) {
          validateActionId(actionId);

          const record = await kvs.get(
            getActionStorageKey(issueKey, actionId)
          );

          if (
            record &&
            VALID_STATUSES.includes(record.status)
          ) {
            statuses[actionId] = record.status;
          }
        }

        return {
          success: true,
          statuses,
        };

      } catch (error) {
        console.error(
          "IncidentIQ get resolution statuses error:",
          error
        );

        return {
          success: false,
          error:
            error.message ||
            "Unable to retrieve saved statuses.",
        };
      }
    }
  );

  // ==========================================
  // SAVE ACTION STATUS AND CHECK CLOSURE
  // ==========================================

  resolver.define(
    "saveResolutionActionStatus",
    async (req) => {
      try {
        const issueKey = String(
          req.payload?.issueKey || ""
        ).trim();

        const actionId = req.payload?.actionId;
        const status = req.payload?.status;

        validateIssueKey(issueKey);
        validateActionId(actionId);

        if (!VALID_STATUSES.includes(status)) {
          throw new Error(
            "Invalid resolution action status."
          );
        }

        const savedPlan = await kvs.get(
          getPlanStorageKey(issueKey)
        );

        if (
          !savedPlan ||
          !Array.isArray(savedPlan.actions) ||
          !savedPlan.actions.some(
            (action) => action.id === actionId
          )
        ) {
          throw new Error(
            "Resolution action not found in the saved plan."
          );
        }

        const updatedAt = new Date().toISOString();

        // Persist individual action status.
        await kvs.set(
          getActionStorageKey(issueKey, actionId),
          {
            status,
            updatedAt,
          }
        );

        // Update saved plan.
        const updatedActions = savedPlan.actions.map(
          (action) =>
            action.id === actionId
              ? { ...action, status }
              : action
        );

        const updatedPlan = {
          ...savedPlan,
          actions: updatedActions,
          progress: calculateProgress(updatedActions),
          updatedAt,
        };

        await kvs.set(
          getPlanStorageKey(issueKey),
          updatedPlan
        );

        // Automatically check closure after saving status.
        let closureCheck;

        try {
          closureCheck =
            await checkAndCloseIncident(issueKey);

        } catch (closureError) {
          console.error(
            "IncidentIQ automatic closure error:",
            closureError
          );

          closureCheck = {
            success: false,
            closed: false,
            error: closureError.message,
          };
        }

        return {
          success: true,
          actionId,
          status,
          updatedAt,
          closureCheck,
        };

      } catch (error) {
        console.error(
          "IncidentIQ save resolution status error:",
          error
        );

        return {
          success: false,
          error:
            error.message ||
            "Unable to save action status.",
        };
      }
    }
  );

  // ==========================================
  // LINK RESOLVED JIRA TICKET TO ACTION
  // ==========================================

  resolver.define(
    "linkResolvedTicketToAction",
    async (req) => {
      try {
        const issueKey = String(
          req.payload?.issueKey || ""
        ).trim();

        const actionId = req.payload?.actionId;

        const ticketKey = String(
          req.payload?.ticketKey || ""
        )
          .trim()
          .toUpperCase();

        validateIssueKey(issueKey);
        validateActionId(actionId);
        validateIssueKey(ticketKey);

        if (ticketKey === issueKey) {
          throw new Error(
            "The incident itself cannot be linked as its resolved ticket."
          );
        }

        const plan = await kvs.get(
          getPlanStorageKey(issueKey)
        );

        if (!plan || !Array.isArray(plan.actions)) {
          throw new Error(
            "No saved resolution plan was found."
          );
        }

        const action = plan.actions.find(
          (item) => item.id === actionId
        );

        if (!action) {
          throw new Error(
            "The resolution action was not found in this plan."
          );
        }

        const response = await api.asUser().requestJira(
          route`/rest/api/3/issue/${ticketKey}?fields=summary,status,resolution,resolutiondate`
        );

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error(
              `Jira ticket ${ticketKey} was not found or you do not have permission to view it.`
            );
          }

          throw new Error(
            `Jira verification failed with HTTP ${response.status}.`
          );
        }

        const jiraIssue = await response.json();

        const fields = jiraIssue.fields || {};
        const statusCategory =
          fields.status?.statusCategory?.key;

        const resolution = fields.resolution;

        const isResolved =
          statusCategory === "done" ||
          Boolean(resolution);

        if (!isResolved) {
          throw new Error(
            `${ticketKey} is not resolved in Jira yet. Resolve it in Jira before linking it here.`
          );
        }

        const linkedTicket = {
          key: jiraIssue.key,
          summary: fields.summary || "",
          status: fields.status?.name || "Resolved",
          statusCategory: statusCategory || "done",
          resolution: resolution?.name || null,
          resolutionDate: fields.resolutiondate || null,
          linkedAt: new Date().toISOString(),
        };

        const updatedActions = plan.actions.map(
          (item) =>
            item.id === actionId
              ? { ...item, resolvedTicket: linkedTicket }
              : item
        );

        const updatedPlan = {
          ...plan,
          actions: updatedActions,
          updatedAt: new Date().toISOString(),
        };

        await kvs.set(
          getPlanStorageKey(issueKey),
          updatedPlan
        );

        console.log(
          "IncidentIQ resolved Jira ticket linked:",
          issueKey,
          actionId,
          ticketKey
        );

        return {
          success: true,
          ticket: linkedTicket,
        };

      } catch (error) {
        console.error(
          "IncidentIQ link resolved ticket error:",
          error
        );

        return {
          success: false,
          error:
            error.message ||
            "Unable to link the resolved Jira ticket.",
        };
      }
    }
  );

  // ==========================================
  // MANUAL CLOSURE CHECK
  // ==========================================

  resolver.define(
    "checkAndCloseIncident",
    async (req) => {
      try {
        const issueKey = String(
          req.payload?.issueKey || ""
        ).trim();

        validateIssueKey(issueKey);

        return await checkAndCloseIncident(issueKey);

      } catch (error) {
        console.error(
          "IncidentIQ manual closure check error:",
          error
        );

        return {
          success: false,
          closed: false,
          error:
            error.message ||
            "Unable to check incident closure.",
        };
      }
    }
  );
}
