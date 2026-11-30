
import { getSimilarIncidents } from "../similar-incidents/similarIncidentService";

export function registerSimilarIncidentResolvers(resolver) {
  resolver.define("getSimilarIncidents", async (req) => {
    try {
      const issueKey = String(req.payload?.issueKey || "").trim();

      if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
        throw new Error(
          "A valid Jira issue key is required, for example FI-1."
        );
      }

      console.log("IncidentIQ Similar Incidents started:", issueKey);

      const result = await getSimilarIncidents(issueKey);

      console.log(
        "IncidentIQ Similar Incidents completed:",
        issueKey,
        "Matches:",
        result.totalMatches
      );

      return result;
    } catch (error) {
      console.error("IncidentIQ Similar Incidents error:", error);

      return {
        success: false,
        error: error.message || "Unable to find similar incidents.",
      };
    }
  });
}
