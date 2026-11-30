
import {
  runChangeImpactAnalysis,
} from "../change-impact/changeImpactEngine";

// ==========================================
// CHANGE IMPACT RESOLVER
// ==========================================

export async function runChangeImpactResolver({ payload }) {
  const issueKey = payload?.issueKey?.trim();

  if (!issueKey) {
    throw new Error("Please provide a Jira issue key.");
  }

  return await runChangeImpactAnalysis(issueKey);
}
