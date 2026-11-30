
import { runIncidentTriage } from "../triage/triageEngine";
import { applyApprovedIncidentPriority } from "../services/jiraService";

export async function runIncidentTriageResolver({ payload }) {
  const issueKey = payload?.issueKey?.trim();

  if (!issueKey) {
    throw new Error("Issue key is required.");
  }

  return await runIncidentTriage(issueKey);
}

export async function approveIncidentTriageResolver({ payload }) {
  const issueKey = payload?.issueKey?.trim();
  const approvedPriority = payload?.approvedPriority;
  const approvalConfirmed = payload?.approvalConfirmed;

  if (!issueKey) {
    throw new Error("Issue key is required.");
  }

  if (approvalConfirmed !== true) {
    throw new Error("Explicit human approval is required.");
  }

  if (!approvedPriority) {
    throw new Error("Approved priority is required.");
  }

  return await applyApprovedIncidentPriority(
    issueKey,
    approvedPriority
  );
}
