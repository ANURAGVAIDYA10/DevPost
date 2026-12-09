
import { TRIAGE_RULES } from "./triageRules";

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function includesSignal(text, signals) {
  return signals.filter((signal) =>
    text.includes(normalize(signal))
  );
}

function getSearchableText(incident) {
  return normalize([
    incident.summary,
    incident.description,
    ...(incident.labels || []),
    ...(incident.components || []).map((item) => item.name),
    incident.issueType,
  ].filter(Boolean).join(" "));
}

function classifyIncident(searchableText) {
  const matches = TRIAGE_RULES.map((rule) => {
    const matchedKeywords = includesSignal(
      searchableText,
      rule.keywords
    );

    return {
      category: rule.category,
      team: rule.team,
      matchedKeywords,
      score: matchedKeywords.length,
    };
  }).filter((match) => match.score > 0);

  matches.sort((a, b) => b.score - a.score);

  const best = matches[0] || null;
  const second = matches[1] || null;

  let confidence = "Insufficient evidence";

  if (best) {
    if (best.score >= 3 && best.score > (second?.score || 0)) {
      confidence = "High";
    } else if (best.score >= 2) {
      confidence = "Moderate";
    } else {
      confidence = "Low";
    }
  }

  return { best, confidence, alternatives: matches.slice(1, 3) };
}

function assessPriority(incident, searchableText) {
  const current = incident.priority || "Unassigned";

  const criticalSignals = includesSignal(searchableText, [
    "complete outage",
    "production outage",
    "entire service unavailable",
    "all users unable to",
    "system down",
    "critical service unavailable",
    "payment processing unavailable",
    "business critical service down",
  ]);

  const highSignals = includesSignal(searchableText, [
    "service unavailable",
    "application unavailable",
    "multiple users affected",
    "major service failure",
    "production failure",
    "cannot access service",
    "database unavailable",
    "authentication service down",
    "payment gateway down",
  ]);

  const moderateSignals = includesSignal(searchableText, [
    "failure",
    "fails",
    "failed",
    "connectivity issue",
    "connection failure",
    "connection fails",
    "unable to connect",
    "connection error",
    "service disruption",
    "intermittent failure",
    "timeout",
    "error",
  ]);

  let recommended = current;
  let reason = "Existing Jira priority retained because the available evidence does not justify changing it.";
  let confidence = "Low";
  let evidenceLevel = "Insufficient";

  if (criticalSignals.length > 0) {
    recommended = "Highest";
    reason = "Explicit critical outage or broad service-unavailability indicators were found.";
    confidence = "High";
    evidenceLevel = "Strong";
  } else if (highSignals.length > 0) {
    recommended = "High";
    reason = "The incident contains a significant service-impact or availability indicator.";
    confidence = "Moderate";
    evidenceLevel = "Moderate";
  } else if (moderateSignals.length > 0) {
    recommended = "Medium";
    reason = "A technical failure or connectivity problem is reported, but its wider service impact is not established.";
    confidence = "Moderate";
    evidenceLevel = "Limited";
  }

  // Do not downgrade an existing Jira priority automatically.
  const priorityRank = {
    Highest: 5,
    High: 4,
    Medium: 3,
    Low: 2,
    Lowest: 1,
    Unassigned: 0,
  };

  if (
    (priorityRank[current] ?? 0) >
    (priorityRank[recommended] ?? 0)
  ) {
    recommended = current;
    reason = "The existing Jira priority is higher than the evidence-based recommendation, so it has been retained.";
  }

  const matchedSignals = [
    ...new Set([
      ...criticalSignals,
      ...highSignals,
      ...moderateSignals,
    ]),
  ];

  return {
    current,
    recommended,
    changed: recommended.toLowerCase() !== current.toLowerCase(),
    reason,
    confidence,
    evidenceLevel,
    matchedSignals,
  };
}

export function analyzeIncident(incident) {
  const searchableText = getSearchableText(incident);

  const classification = classifyIncident(searchableText);
  const priority = assessPriority(incident, searchableText);

  const bestMatch = classification.best;

  return {
    category: {
      recommended: bestMatch?.category || "Unclassified",
      confidence: classification.confidence,
      matchedKeywords: bestMatch?.matchedKeywords || [],
      alternatives: classification.alternatives.map((item) => ({
        category: item.category,
        score: item.score,
      })),
    },

    assignment: {
      recommendedTeam: bestMatch?.team || "Manual assignment required",
      reason: bestMatch
        ? `Category matched using: ${bestMatch.matchedKeywords.join(", ")}.`
        : "There is insufficient evidence to recommend a technical team.",
    },

    priority,

    assessment: {
      currentStatus: incident.status || "Unknown",
      currentAssignee:
        typeof incident.assignee === "string"
          ? incident.assignee
          : incident.assignee?.displayName || "Unassigned",
      requiresHumanReview: true,
      businessImpactVerified: false,
    },

    evidence: {
      summary: incident.summary || "",
      matchedKeywords: bestMatch?.matchedKeywords || [],
      matchedPrioritySignals: priority.matchedSignals,
      labels: incident.labels || [],
      components: incident.components || [],
    },

    warnings: [
      "Recommendations are generated using deterministic evidence-based rules, not an AI-confirmed diagnosis.",
      "Affected user counts and business impact are not assumed when they are absent from Jira.",
      "Priority changes require human approval.",
      "Recommended team names are suggestions and are not verified Jira groups.",
    ],
  };
}
