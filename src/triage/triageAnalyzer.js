
import { TRIAGE_RULES } from "./triageRules";

export function analyzeIncident(incident) {
  const searchableText = [
    incident.summary,
    incident.description,
    ...(incident.labels || []),
    ...(incident.components || []).map((item) => item.name),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  // Identify the incident category and recommended team.
  const matches = TRIAGE_RULES.map((rule) => {
    const matchedKeywords = rule.keywords.filter((keyword) =>
      searchableText.includes(keyword)
    );

    return {
      category: rule.category,
      team: rule.team,
      matchedKeywords,
      score: matchedKeywords.length,
    };
  }).filter((item) => item.score > 0);

  matches.sort((a, b) => b.score - a.score);

  const bestMatch = matches[0] || null;

  // Recommend priority using incident evidence.
  const currentPriority = incident.priority || "Unassigned";

  let recommendedPriority = currentPriority;
  let priorityReason = "Existing Jira priority retained.";

  const criticalKeywords = [
    "service unavailable",
    "complete outage",
    "system down",
    "payment unavailable",
    "production outage",
  ];

  const highKeywords = [
    "multiple users",
    "major failure",
    "gateway timeout",
    "critical error",
  ];

  const criticalMatch = criticalKeywords.some((keyword) =>
    searchableText.includes(keyword)
  );

  const highMatch = highKeywords.some((keyword) =>
    searchableText.includes(keyword)
  );

  if (criticalMatch) {
    recommendedPriority = "Highest";
    priorityReason =
      "Incident description contains a critical service availability indicator.";
  } else if (highMatch) {
    recommendedPriority = "High";
    priorityReason =
      "Incident description contains indicators of a significant technical failure.";
  }

  const priorityChanged =
    recommendedPriority.toLowerCase() !==
    currentPriority.toLowerCase();

  return {
    category: {
      recommended: bestMatch?.category || "Unclassified",
      confidence: bestMatch
        ? bestMatch.score >= 2
          ? "Moderate"
          : "Low"
        : "Insufficient evidence",
      matchedKeywords: bestMatch?.matchedKeywords || [],
    },

    assignment: {
      recommendedTeam: bestMatch?.team || "Manual assignment required",
      reason: bestMatch
        ? `Matched incident keywords: ${bestMatch.matchedKeywords.join(", ")}`
        : "No matching technical category was identified.",
    },

    priority: {
      current: currentPriority,
      recommended: recommendedPriority,
      changed: priorityChanged,
      reason: priorityReason,
    },

    assessment: {
      currentStatus: incident.status,
      currentAssignee: incident.assignee?.displayName || "Unassigned",
      requiresHumanReview: true,
    },

    evidence: {
      summary: incident.summary,
      matchedKeywords: bestMatch?.matchedKeywords || [],
      labels: incident.labels || [],
      components: incident.components || [],
    },

    warnings: [
      "Recommendations are generated using deterministic keyword rules.",
      "Business impact and affected user counts have not been independently verified.",
      "Recommended team names are suggestions, not confirmed Jira project roles or groups.",
    ],
  };
}
