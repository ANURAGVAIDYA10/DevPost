
import { buildPostmortem } from "../postmortem/postmortemBuilder";

export function registerPostmortemResolvers(resolver) {
  resolver.define("generatePostmortem", async ({ payload }) => {
    try {
      const { issueKey, rcaReport, resolutionPlan } = payload || {};

      if (!issueKey || !/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
        throw new Error("A valid Jira issue key is required.");
      }

      return await buildPostmortem(
        issueKey,
        rcaReport,
        resolutionPlan
      );
    } catch (error) {
      console.error("Postmortem generation failed:", error);

      return {
        success: false,
        error: error.message || "Unable to generate postmortem.",
      };
    }
  });
}
