
const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "this", "that",
  "was", "were", "are", "is", "has", "have", "had",
  "into", "when", "where", "what", "how", "why",
  "issue", "incident", "error", "failed", "failure",
  "unable", "user", "users", "system", "service",
]);

function tokenize(value = "") {
  return new Set(
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
  );
}

function calculateJaccardSimilarity(textA = "", textB = "") {
  const wordsA = tokenize(textA);
  const wordsB = tokenize(textB);

  if (!wordsA.size || !wordsB.size) return 0;

  const intersection = [...wordsA].filter((word) =>
    wordsB.has(word)
  ).length;

  const union = new Set([...wordsA, ...wordsB]).size;

  return intersection / union;
}


function calculateSimilarity(incident, candidate) {
  const summaryScore = calculateJaccardSimilarity(
    incident.summary,
    candidate.summary
  );

  const descriptionScore = calculateJaccardSimilarity(
    incident.description,
    candidate.description
  );

  const priorityScore =
    incident.priority !== "Unknown" &&
    incident.priority === candidate.priority
      ? 1
      : 0;

  // Generic JSM request types are not useful similarity signals.
  const genericTypes = new Set([
    "submit a request or incident",
    "service request",
    "request",
  ]);

  const normalizedType = (incident.issueType || "").toLowerCase();

  const issueTypeScore =
    normalizedType &&
    !genericTypes.has(normalizedType) &&
    normalizedType === (candidate.issueType || "").toLowerCase()
      ? 1
      : 0;

  const score =
    summaryScore * 0.70 +
    descriptionScore * 0.25 +
    priorityScore * 0.03 +
    issueTypeScore * 0.02;

  const reasons = [];

  if (summaryScore >= 0.2) {
    reasons.push("Similar incident summary");
  }

  if (descriptionScore >= 0.2) {
    reasons.push("Similar incident description");
  }

  if (priorityScore) {
    reasons.push("Same priority");
  }

  if (issueTypeScore) {
    reasons.push("Same specific issue type");
  }

  return {
    score: Math.round(score * 100),
    reasons,
  };
}


export function findSimilarIncidents(incident, candidates, limit = 10) {
  return candidates
    .map((candidate) => {
      const similarity = calculateSimilarity(incident, candidate);

      return {
        ...candidate,
        similarityScore: similarity.score,
        matchingReasons: similarity.reasons,
      };
    })
    .filter((candidate) => candidate.similarityScore >= 10)
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, limit);
}
