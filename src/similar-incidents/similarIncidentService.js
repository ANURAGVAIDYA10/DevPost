
import { collectSimilarIncidentData } from "./incidentCollector";
import { findSimilarIncidents } from "./similarityEngine";

export async function getSimilarIncidents(issueKey) {
  const data = await collectSimilarIncidentData(issueKey);

  const similarIncidents = findSimilarIncidents(
    data.incident,
    data.candidates,
    10
  );

  return {
    success: true,
    issueKey,
    totalCandidatesChecked: data.candidates.length,
    totalMatches: similarIncidents.length,
    matches: similarIncidents,
    generatedAt: new Date().toISOString(),
  };
}
