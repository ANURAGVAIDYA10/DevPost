
import { invoke } from "@forge/bridge";

export function generateResolutionPlan(issueKey, rcaReport) {
  return invoke("generateResolutionPlan", {
    issueKey,
    rcaReport,
  });
}
