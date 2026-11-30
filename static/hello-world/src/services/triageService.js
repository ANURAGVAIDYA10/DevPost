
import { invoke } from "@forge/bridge";

export async function runIncidentTriage(issueKey) {
  if (!issueKey?.trim()) {
    throw new Error("A valid Jira issue key is required.");
  }

  return invoke("runIncidentTriage", {
    issueKey: issueKey.trim(),
  });
}

export async function approveIncidentTriage(issueKey, approvedPriority) {
  if (!issueKey?.trim() || !approvedPriority) {
    throw new Error("Issue key and approved priority are required.");
  }

  return invoke("approveIncidentTriage", {
    issueKey: issueKey.trim(),
    approvedPriority,
    approvalConfirmed: true,
  });
}
