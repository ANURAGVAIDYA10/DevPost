import { invoke } from "@forge/bridge";

export function getIncidentTimeline(issueKey) {
  return invoke("getIncidentTimeline", {
    issueKey,
  });
}