import { invoke } from "@forge/bridge";

export function runIncidentRCA(issueKey) {
  return invoke("runIncidentRCA", { issueKey });
}