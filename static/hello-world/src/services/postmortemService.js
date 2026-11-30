
import { invoke } from "@forge/bridge";

export function generatePostmortem(
  issueKey,
  rcaReport,
  resolutionPlan
) {
  return invoke("generatePostmortem", {
    issueKey,
    rcaReport,
    resolutionPlan,
  });
}
