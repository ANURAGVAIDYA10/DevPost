
import { invoke } from "@forge/bridge";

export async function runChangeImpactAnalysis(issueKey) {
  if (!issueKey || !issueKey.trim()) {
    throw new Error("Please enter a valid Jira issue key.");
  }

  return invoke("runChangeImpactAnalysis", {
    issueKey: issueKey.trim(),
  });
}
