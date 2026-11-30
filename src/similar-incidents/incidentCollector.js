
import {
  getIncidentByKey,
  searchSimilarIncidentCandidates,
} from "../services/jiraService";

import { extractDescription } from "../utils/jiraHelpers";

export async function collectSimilarIncidentData(issueKey) {
  const incident = await getIncidentByKey(issueKey);

  if (!incident?.fields) {
    throw new Error(`Unable to retrieve incident ${issueKey}`);
  }

  const projectKey = issueKey.split("-")[0];

  const candidates = await searchSimilarIncidentCandidates(
    projectKey,
    issueKey,
    50
  );

  return {
    incident: {
      key: issueKey,
      summary: incident.fields.summary || "",
      description: extractDescription(incident.fields.description),
      status: incident.fields.status?.name || "Unknown",
      priority: incident.fields.priority?.name || "Unknown",
      issueType: incident.fields.issuetype?.name || "Unknown",
    },
    candidates: candidates.map((candidate) => ({
      ...candidate,
      description: extractDescription(candidate.description),
    })),
  };
}
