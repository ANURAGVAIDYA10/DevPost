
import { invoke } from "@forge/bridge";

export function getSimilarIncidents(issueKey) {
  return invoke("getSimilarIncidents", { issueKey });
}
