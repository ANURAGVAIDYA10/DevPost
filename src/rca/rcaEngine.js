
import {
  collectIncidentEvidence,
} from "./evidenceCollector";

import {
  generateHypotheses,
} from "./hypothesisGenerator";

export async function runIncidentRCA(issueKey) {
  const evidence = await collectIncidentEvidence(issueKey);

  const hypotheses = generateHypotheses(evidence);

  return {
    success: true,

    report: {
      incident: evidence.incident,

      linkedIssues: evidence.linkedIssues,

      knowledgeDocuments: evidence.documents.map((doc) => ({
        id: doc.id,
        title: doc.title,
        spaceKey: doc.spaceKey,
        url: doc.url,
        content: doc.content,
      })),

      hypotheses,

      evidenceSources: evidence.evidenceSources,

      conclusion: {
        status: "ROOT_CAUSE_UNDETERMINED",
        message:
          "The available evidence is insufficient to confirm a root cause. Further investigation is required.",
      },

      generatedAt: new Date().toISOString(),
    },
  };
}
