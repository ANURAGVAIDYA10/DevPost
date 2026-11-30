
import { getIncidentForTriage } from "../services/jiraService";
import { extractDescription } from "../utils/jiraHelpers";
import { analyzeIncident } from "./triageAnalyzer";

export async function runIncidentTriage(issueKey) {
  const jiraIncident = await getIncidentForTriage(issueKey);

  const incident = {
    ...jiraIncident,
    description: extractDescription(jiraIncident.description),
  };

  const recommendations = analyzeIncident(incident);

  return {
    success: true,
    issueKey: incident.key,
    incident: {
      summary: incident.summary,
      status: incident.status,
      priority: incident.priority,
      assignee: incident.assignee,
      project: incident.project,
    },
    recommendations,
    approval: {
      status: "PENDING",
      required: true,
      message: "Human approval is required before applying Jira changes.",
    },
    generatedAt: new Date().toISOString(),
  };
}
