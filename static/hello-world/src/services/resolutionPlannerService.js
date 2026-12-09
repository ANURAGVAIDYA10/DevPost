
import { invoke } from "@forge/bridge";

// Generate a new resolution plan.
export function generateResolutionPlan(issueKey, rcaReport) {
  return invoke("generateResolutionPlan", {
    issueKey,
    rcaReport,
  });
}

// Retrieve saved resolution plan.
export function getSavedResolutionPlan(issueKey) {
  return invoke("getSavedResolutionPlan", {
    issueKey,
  });
}

// Retrieve saved action statuses.
export function getResolutionActionStatuses(issueKey, actionIds) {
  return invoke("getResolutionActionStatuses", {
    issueKey,
    actionIds,
  });
}

// Save action status.
export function saveResolutionActionStatus(issueKey, actionId, status) {
  return invoke("saveResolutionActionStatus", {
    issueKey,
    actionId,
    status,
  });
}

// Link a resolved Jira ticket to an action.
export function linkResolvedTicketToAction(issueKey, actionId, ticketKey) {
  return invoke("linkResolvedTicketToAction", {
    issueKey,
    actionId,
    ticketKey,
  });
}


// Check whether the incident can be automatically closed.
export function checkAndCloseIncident(issueKey) {
  return invoke("checkAndCloseIncident", {
    issueKey,
  });
}
