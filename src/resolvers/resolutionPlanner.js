
import { buildResolutionPlan } from "../resolution-planner/planBuilder";
import { validateResolutionPlanRequest } from "../resolution-planner/planValidator";

export function registerResolutionPlannerResolvers(resolver) {
  resolver.define("generateResolutionPlan", async (req) => {
    try {
      const issueKey = String(
        req.payload?.issueKey || ""
      ).trim();

      const rcaReport = req.payload?.rcaReport;

      validateResolutionPlanRequest(issueKey, rcaReport);

      console.log(
        "IncidentIQ Resolution Planner started:",
        issueKey
      );

      const result = buildResolutionPlan(issueKey, rcaReport);

      console.log(
        "IncidentIQ Resolution Planner completed:",
        issueKey,
        "Actions:",
        result.plan.actions.length
      );

      return result;
    } catch (error) {
      console.error(
        "IncidentIQ Resolution Planner error:",
        error
      );

      return {
        success: false,
        error:
          error.message ||
          "Unable to generate the resolution plan.",
      };
    }
  });
}
