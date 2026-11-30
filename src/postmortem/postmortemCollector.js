
import {
  getIncidentByKey,
  getLinkedIssues,
  getIssueChangelog,
  getIssueComments,
} from "../services/jiraService";

import { collectIncidentTimeline } from "../timeline/eventCollector";
import { collectIncidentEvidence } from "../rca/evidenceCollector";

export async function collectPostmortemData(
  issueKey,
  rcaReport = null,
  resolutionPlan = null
) {
  const [
    incidentResult,
    linkedIssues,
    changelog,
    comments,
    timelineResult,
    evidenceResult,
  ] = await Promise.all([
    getIncidentByKey(issueKey),
    getLinkedIssues(issueKey),
    getIssueChangelog(issueKey),
    getIssueComments(issueKey),
    collectIncidentTimeline(issueKey),
    collectIncidentEvidence(issueKey),
  ]);

  const fields = incidentResult.fields || {};

  const incident = {
    key: incidentResult.key,
    summary: fields.summary || "Unknown incident",
    description: fields.description || null,
    status: fields.status?.name || "Unknown",
    priority: fields.priority?.name || "Unknown",
    issueType: fields.issuetype?.name || "Unknown",
    created: fields.created || null,
    updated: fields.updated || null,
    resolution: fields.resolution?.name || null,
    resolutionDate: fields.resolutiondate || null,
  };

  return {
    issueKey,
    incident,
    linkedIssues,
    changelog,
    comments,
    timeline: timelineResult.events || [],
    timelineWarnings: timelineResult.warnings || [],
    evidence: evidenceResult,
    rcaReport,
    resolutionPlan,
    collectedAt: new Date().toISOString(),
  };
}
