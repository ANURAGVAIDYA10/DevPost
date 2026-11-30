
import { runIncidentRCA } from "../rca/rcaEngine";

import {
  buildResolutionPlan,
} from "../resolution-planner/planBuilder";

import {
  validateResolutionPlanRequest,
} from "../resolution-planner/planValidator";

export async function generateResolutionPlanAction(payload) {
  try {
    const issueKey = String(payload?.issueKey || "").trim();

    if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
      throw new Error(
        "A valid Jira issue key is required, for example FI-1."
      );
    }

    console.log(
      "Rovo Resolution Planner started:",
      issueKey
    );

    // Step 1: Generate RCA report.
    const rcaResult = await runIncidentRCA(issueKey);

    if (!rcaResult?.success || !rcaResult?.report) {
      throw new Error(
        rcaResult?.error || "Unable to generate RCA report."
      );
    }

    const rcaReport = rcaResult.report;

    // Step 2: Validate the resolution plan request.
    validateResolutionPlanRequest(issueKey, rcaReport);

    // Step 3: Generate the resolution plan.
    const result = buildResolutionPlan(
      issueKey,
      rcaReport
    );

    console.log(
      "Rovo Resolution Planner completed:",
      issueKey,
      "Actions:",
      result.plan?.actions?.length || 0
    );

    return result;

  } catch (error) {
    console.error(
      "Rovo Resolution Planner error:",
      error
    );

    return {
      success: false,
      error:
        error.message ||
        "Unable to generate the resolution plan.",
    };
  }
}
