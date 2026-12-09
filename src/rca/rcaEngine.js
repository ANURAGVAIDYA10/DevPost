
import {
  collectIncidentEvidence,
} from "./evidenceCollector";

import {
  generateHypotheses,
} from "./hypothesisGenerator";

// ==========================================
// MAP CONFLUENCE DOCUMENT
// ==========================================

function mapDocument(doc) {
  return {
    id: doc.id,
    title: doc.title,
    spaceKey: doc.spaceKey || "DKB",
    url: doc.url || null,
    content: doc.content || "",

    relevanceScore: doc.relevanceScore ?? 0,

    matchedTerms: doc.matchedTerms || [],
    matchedConcepts: doc.matchedConcepts || [],

    titleMatches: doc.titleMatches || [],
    contentMatches: doc.contentMatches || [],

    matchReason: doc.matchReason || "",
  };
}

// ==========================================
// RUN ROOT CAUSE ANALYSIS
// ==========================================

export async function runIncidentRCA(issueKey) {
  if (!issueKey || typeof issueKey !== "string") {
    throw new Error("A valid Jira issue key is required.");
  }

  const normalizedKey = issueKey.trim().toUpperCase();

  if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(normalizedKey)) {
    throw new Error("Invalid Jira issue key format.");
  }

  // 1. Collect Jira and Confluence evidence.
  const evidence = await collectIncidentEvidence(normalizedKey);

  if (!evidence?.incident) {
    throw new Error("Unable to retrieve incident evidence.");
  }

  // 2. Separate primary and secondary knowledge.
  const primaryDocuments = evidence.documents || [];
  const relatedDocuments = evidence.relatedDocuments || [];

  // 3. Generate hypotheses using primary evidence only.
  // Secondary documents are intentionally excluded.
  const hypotheses = generateHypotheses({
    ...evidence,
    documents: primaryDocuments,
  });

  // 4. Map documents while preserving relevance metadata.
  const knowledgeDocuments = primaryDocuments.map(mapDocument);

  const relatedKnowledgeDocuments =
    relatedDocuments.map(mapDocument);

  // 5. Build evidence source counts.
  const evidenceSources = {
    jiraIncident: true,

    linkedIssues: evidence.linkedIssues?.length || 0,

    confluenceDocuments: knowledgeDocuments.length,

    relatedKnowledgeDocuments:
      relatedKnowledgeDocuments.length,
  };

  // 6. Return investigation report.
  return {
    success: true,

    report: {
      incident: evidence.incident,

      linkedIssues: evidence.linkedIssues || [],

      // Strongly relevant documents.
      knowledgeDocuments,

      // Weaker matches available for reference only.
      relatedKnowledgeDocuments,

      // Evidence-based potential causes.
      hypotheses,

      evidenceSources,

      // Root cause is never automatically confirmed.
      conclusion: {
        status: "ROOT_CAUSE_UNDETERMINED",

        message:
          hypotheses.length > 0
            ? "Potential root-cause leads were identified from Jira evidence and strongly relevant knowledge documents. These are not confirmed causes. Further investigation and validation are required."
            : "The available incident-specific evidence is insufficient to identify a potential root cause. Further investigation is required.",
      },

      generatedAt: new Date().toISOString(),
    },
  };
}
