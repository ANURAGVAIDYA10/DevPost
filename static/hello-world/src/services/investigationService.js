import { invoke } from "@forge/bridge";

export function getLinkedIssues(issueKey) {
  return invoke("getLinkedIssues", { issueKey });
}