
import { collectChangeImpactEvidence } from "./changeImpactCollector";
import { analyzeChangeImpact } from "./changeImpactAnalyzer";

// ==========================================
// CHANGE IMPACT ENGINE
// ==========================================

export async function runChangeImpactAnalysis(issueKey) {
  if (!issueKey || typeof issueKey !== "string") {
    throw new Error("A valid Jira issue key is required.");
  }

  const normalizedKey = issueKey.trim().toUpperCase();

  // STEP 1: Collect Jira evidence
  const collectedData = await collectChangeImpactEvidence(
    normalizedKey
  );

  // STEP 2: Analyze collected evidence
  const analysis = analyzeChangeImpact(collectedData);

  // STEP 3: Build final report
  return {
    success: true,

    report: {
      ...analysis,

      evidenceSummary: collectedData.evidenceSummary,

      collection: {
        linkedIssues: collectedData.linkedIssues,
        projectIssuesRetrieved:
          collectedData.projectIssues.length,
      },
    },

    generatedAt: new Date().toISOString(),
  };
}
