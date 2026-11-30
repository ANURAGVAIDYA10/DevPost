
import {
  runIncidentRCA,
} from "../rca/rcaEngine";

export function registerRCAResolvers(resolver) {
  resolver.define("runIncidentRCA", async (req) => {
    try {
      const issueKey = String(
        req.payload?.issueKey || ""
      ).trim();

      if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
        throw new Error(
          "A valid Jira issue key is required, for example FI-1."
        );
      }

      console.log(
        "IncidentIQ RCA started for:",
        issueKey
      );

      const result = await runIncidentRCA(issueKey);

      console.log(
        "IncidentIQ RCA completed for:",
        issueKey,
        "Hypotheses:",
        result.report.hypotheses.length
      );

      return result;

    } catch (error) {
      console.error(
        "IncidentIQ RCA error:",
        error
      );

      return {
        success: false,
        error: error.message,
      };
    }
  });
}
