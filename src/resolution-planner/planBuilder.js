
import { generateResolutionActions } from "./planGenerator";

export function buildResolutionPlan(issueKey, rcaReport) {
  const actions = generateResolutionActions(rcaReport);

  const totalActions = actions.length;

  return {
    success: true,
    plan: {
      id: `plan-${issueKey}-${Date.now()}`,
      issueKey,
      title: `Resolution Plan for ${issueKey}`,
      summary:
        "Recommended actions generated from the available root cause analysis evidence.",
      rootCauseConclusion:
        rcaReport?.conclusion || "ROOT_CAUSE_UNDETERMINED",
      actions,
      progress: {
        total: totalActions,
        completed: 0,
        inProgress: 0,
        pending: totalActions,
        percentage: 0,
      },
      approval: {
        status: "NOT_REQUESTED",
        approvedBy: null,
        approvedAt: null,
      },
      generatedAt: new Date().toISOString(),
    },
  };
}
