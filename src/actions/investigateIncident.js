
import { collectIncidentEvidence } from "../rca/evidenceCollector";

export async function investigateIncidentAction(payload, context) {
  try {
    const issueKey = String(payload?.issueKey || "").trim();

    if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
      return {
        success: false,
        error: "A valid Jira issue key is required, for example FI-1.",
      };
    }

    console.log("Rovo investigating incident:", issueKey);

    // Reuse the existing RCA evidence collector.
    const evidence = await collectIncidentEvidence(issueKey);

    const result = {
      success: true,

      incident: evidence.incident,

      linkedIssues: evidence.linkedIssues,

      documents: evidence.documents,

      evidenceSources: evidence.evidenceSources,

      investigationGuidance: [
        "Analyze the incident description and priority.",
        "Examine linked engineering issues for relevant technical evidence.",
        "Review retrieved Confluence runbooks and troubleshooting guides.",
        "Identify possible root causes supported by retrieved evidence.",
        "Clearly distinguish confirmed facts from hypotheses.",
        "Recommend further investigation and resolution steps.",
      ],
    };

    console.log(
      "Rovo investigation completed:",
      issueKey,
      "Linked issues:",
      evidence.linkedIssues.length,
      "Confluence documents:",
      evidence.documents.length
    );

    return result;

  } catch (error) {
    console.error("Rovo investigation error:", error);

    return {
      success: false,
      error: error.message || "Incident investigation failed.",
    };
  }
}
