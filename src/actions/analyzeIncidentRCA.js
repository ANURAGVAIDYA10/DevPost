
import { runIncidentRCA } from "../rca/rcaEngine";

export async function analyzeIncidentRCAAction(payload) {
  try {
    const issueKey = String(payload?.issueKey || "").trim();

    if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
      throw new Error(
        "A valid Jira issue key is required, for example FI-1."
      );
    }

    console.log("Rovo RCA analysis started:", issueKey);

    const result = await runIncidentRCA(issueKey);

    console.log(
      "Rovo RCA analysis completed:",
      issueKey,
      "Hypotheses:",
      result.report?.hypotheses?.length || 0
    );

    return result;

  } catch (error) {
    console.error("Rovo RCA analysis error:", error);

    return {
      success: false,
      error: error.message || "Unable to analyze incident root cause.",
    };
  }
}
