
import { runIncidentRCA } from "../rca/rcaEngine";

import {
  buildResolutionPlan,
} from "../resolution-planner/planBuilder";

import {
  validateResolutionPlanRequest,
} from "../resolution-planner/planValidator";

import {
  buildPostmortem,
} from "../postmortem/postmortemBuilder";

export async function generateIncidentPostmortemAction(payload) {
  try {
    const issueKey = String(payload?.issueKey || "").trim();

    if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
      throw new Error(
        "A valid Jira issue key is required, for example FI-1."
      );
    }

    console.log(
      "Rovo Postmortem generation started:",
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

    // Step 2: Generate resolution plan.
    validateResolutionPlanRequest(issueKey, rcaReport);

    const resolutionResult = buildResolutionPlan(
      issueKey,
      rcaReport
    );

    if (!resolutionResult?.success || !resolutionResult?.plan) {
      throw new Error(
        resolutionResult?.error || "Unable to generate resolution plan."
      );
    }

    // Step 3: Generate postmortem.
    const result = await buildPostmortem(
      issueKey,
      rcaReport,
      resolutionResult
    );

    console.log(
      "Rovo Postmortem generation completed:",
      issueKey
    );

    return result;

  } catch (error) {
    console.error(
      "Rovo Postmortem generation error:",
      error
    );

    return {
      success: false,
      error:
        error.message ||
        "Unable to generate incident postmortem.",
    };
  }
}
