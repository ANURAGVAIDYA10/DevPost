
import {
  getIncidentByKey,
} from "../services/jiraService";

import {
  extractDescription,
  mapLinkedIssues,
} from "../utils/jiraHelpers";

import {
  searchConfluencePages,
} from "../services/confluenceService";

export async function collectIncidentEvidence(issueKey) {
  // 1. Retrieve the source Jira issue.
  const jiraData = await getIncidentByKey(issueKey);
  const fields = jiraData.fields;

  const incident = {
    key: jiraData.key,
    summary: fields.summary,
    description: extractDescription(fields.description),
    issueType: fields.issuetype?.name || "Unknown",
    status: fields.status?.name || "Unknown",
    priority: fields.priority?.name || "Unassigned",
    created: fields.created,
    updated: fields.updated,
  };

  // 2. Retrieve directly linked Jira issues.
  const linkedIssues = mapLinkedIssues(
    fields.issuelinks || []
  );

  // 3. Search Confluence using the incident's actual details.
  const searchTerm = [
    incident.summary,
    incident.description,
  ]
    .filter(Boolean)
    .join(" ");

  const knowledgeResult = await searchConfluencePages(
    searchTerm
  );

  if (!knowledgeResult.success) {
    throw new Error(
      knowledgeResult.error ||
      "Confluence knowledge retrieval failed."
    );
  }

return {
  incident,
  linkedIssues,

  documents: knowledgeResult.documents || [],
  relatedDocuments: knowledgeResult.relatedDocuments || [],

  evidenceSources: {
    jiraIncident: true,
    linkedIssues: linkedIssues.length,
    confluenceDocuments: knowledgeResult.documents?.length || 0,
    relatedKnowledgeDocuments:
      knowledgeResult.relatedDocuments?.length || 0,
  },
};
}
