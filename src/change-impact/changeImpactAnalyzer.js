
const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "this", "that",
  "are", "was", "were", "has", "have", "had", "into",
  "after", "before", "when", "where", "what", "which",
  "will", "would", "could", "should", "can", "not",
  "but", "its", "our", "their", "there", "then",
  "been", "being", "all", "any", "some", "issue",
  "task", "bug", "story", "doc", "paragraph", "text",
  "content", "node", "jira", "project", "description",
  "test", "testing",
]);

function tokenize(text) {
  return [...new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .map((word) => word.trim())
      .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
  )];
}

function normalizeNames(items, property) {
  return (items || [])
    .map((item) => String(
      typeof item === "string" ? item : item?.[property] || ""
    ).toLowerCase().trim())
    .filter(Boolean);
}

function getText(issue) {
  return [
    issue.summary,
    issue.description,
    ...(issue.labels || []),
    ...(issue.components || []).map((item) => item.name),
  ].filter(Boolean).join(" ");
}

function getComponentMatches(source, candidate) {
  const sourceComponents = normalizeNames(source.components, "name");
  const candidateComponents = normalizeNames(candidate.components, "name");

  return sourceComponents.filter((name) =>
    candidateComponents.includes(name)
  );
}

function getLabelMatches(source, candidate) {
  const sourceLabels = normalizeNames(source.labels);
  const candidateLabels = normalizeNames(candidate.labels);

  return sourceLabels.filter((name) =>
    candidateLabels.includes(name)
  );
}

function getKeywordMatches(source, candidate) {
  const sourceWords = tokenize(getText(source));
  const candidateWords = new Set(tokenize(getText(candidate)));

  return sourceWords.filter((word) => candidateWords.has(word));
}

function calculateImpact(source, candidate, linkedIssueKeys) {
  const componentMatches = getComponentMatches(source, candidate);
  const labelMatches = getLabelMatches(source, candidate);
  const keywordMatches = getKeywordMatches(source, candidate);

  const directlyLinked = linkedIssueKeys.has(candidate.key);

  // Direct links and shared structured Jira metadata carry
  // more weight than generic description keyword overlap.
  const directLinkScore = directlyLinked ? 60 : 0;
  const componentScore = Math.min(componentMatches.length * 25, 40);
  const labelScore = Math.min(labelMatches.length * 10, 20);
  const keywordScore = Math.min(keywordMatches.length * 2, 10);

  const score = Math.min(
    directLinkScore + componentScore + labelScore + keywordScore,
    100
  );

  // Do not classify an issue with no evidence as LOW risk.
  if (score === 0) return null;

  let riskLevel = "LOW";

  if (score >= 70) {
    riskLevel = "HIGH";
  } else if (score >= 35) {
    riskLevel = "MEDIUM";
  }

  const reasons = [];

  if (directlyLinked) {
    reasons.push("Direct Jira issue relationship exists.");
  }

  if (componentMatches.length) {
    reasons.push(`Shared components: ${componentMatches.join(", ")}.`);
  }

  if (labelMatches.length) {
    reasons.push(`Shared labels: ${labelMatches.join(", ")}.`);
  }

  if (keywordMatches.length) {
    reasons.push(
      `Shared technical keywords: ${keywordMatches.slice(0, 8).join(", ")}.`
    );
  }

  return {
    key: candidate.key,
    summary: candidate.summary || "Summary unavailable",
    project: candidate.project || {
      key: candidate.key?.split("-")[0] || null,
    },
    issueType: candidate.issueType || "Unknown",
    status: candidate.status || "Unknown",
    priority: candidate.priority || "Unassigned",

    score,
    riskLevel,
    directlyLinked,

    evidence: {
      directLinkScore,
      componentScore,
      labelScore,
      keywordScore,
      componentMatches,
      labelMatches,
      keywordMatches: keywordMatches.slice(0, 10),
    },

    reasons,

    retrievalStatus: candidate.retrievalStatus || "FULL",
  };
}

export function analyzeChangeImpact(collectedData) {
  if (!collectedData?.success || !collectedData.sourceIssue) {
    throw new Error("Valid collected Jira evidence is required.");
  }

  const source = collectedData.sourceIssue;
  const linkedIssues = collectedData.linkedIssues || [];
  const projectIssues = collectedData.projectIssues || [];

  const linkedIssueKeys = new Set(
    linkedIssues.map((issue) => issue.key)
  );

  // Insert project results first, then merge full linked-issue
  // records so they do not get overwritten by partial records.
  const candidateMap = new Map();

  for (const issue of projectIssues) {
    if (issue.key && issue.key !== source.key) {
      candidateMap.set(issue.key, issue);
    }
  }

  for (const issue of linkedIssues) {
    if (issue.key && issue.key !== source.key) {
      candidateMap.set(issue.key, {
        ...(candidateMap.get(issue.key) || {}),
        ...issue,
        components: issue.components?.length
          ? issue.components
          : candidateMap.get(issue.key)?.components || [],
        labels: issue.labels?.length
          ? issue.labels
          : candidateMap.get(issue.key)?.labels || [],
        description: issue.description ||
          candidateMap.get(issue.key)?.description || "",
      });
    }
  }

  const allCandidates = [...candidateMap.values()];

  const analyzedResults = allCandidates.map((candidate) =>
    calculateImpact(source, candidate, linkedIssueKeys)
  );

  const affectedIssues = analyzedResults
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  const highRiskCount = affectedIssues.filter(
    (issue) => issue.riskLevel === "HIGH"
  ).length;

  const mediumRiskCount = affectedIssues.filter(
    (issue) => issue.riskLevel === "MEDIUM"
  ).length;

  const lowRiskCount = affectedIssues.filter(
    (issue) => issue.riskLevel === "LOW"
  ).length;

  const directlyLinkedCount = affectedIssues.filter(
    (issue) => issue.directlyLinked
  ).length;

  let overallRisk = "LOW";

  if (highRiskCount > 0) {
    overallRisk = "HIGH";
  } else if (mediumRiskCount > 0) {
    overallRisk = "MEDIUM";
  }

  const affectedComponents = [
    ...new Set(
      affectedIssues.flatMap((issue) =>
        issue.evidence.componentMatches
      )
    ),
  ];

  const projectCounts = {};

  for (const issue of affectedIssues) {
    const projectKey = issue.project?.key || "UNKNOWN";
    projectCounts[projectKey] = (projectCounts[projectKey] || 0) + 1;
  }

  return {
    success: true,

    sourceIssue: {
      key: source.key,
      summary: source.summary,
      issueType: source.issueType,
      status: source.status,
      priority: source.priority,
      project: source.project,
      components: source.components || [],
    },

    assessment: {
      overallRisk,
      totalAnalyzed: allCandidates.length,
      matchedCandidates: affectedIssues.length,
      excludedWithoutEvidence: allCandidates.length - affectedIssues.length,
      highRiskCount,
      mediumRiskCount,
      lowRiskCount,
      directlyLinkedCount,
      affectedComponents,
      projectCounts,
    },

    affectedIssues,

    methodology: {
      type: "Deterministic evidence-based similarity scoring",
      scoring: {
        directLink: 60,
        sharedComponent: 25,
        sharedLabel: 10,
        sharedKeyword: 2,
      },
      thresholds: {
        high: "70-100",
        medium: "35-69",
        low: "1-34",
        excluded: "0",
      },
    },

    warnings: [
      "Scores represent evidence similarity and relationships, not confirmed causation.",
      "Directly linked issues are stronger evidence than keyword-only matches.",
      "Shared keywords alone do not prove that an issue will be affected.",
      "Issues outside the retrieved project issue set may not be represented.",
      "The assessment does not replace human change review.",
    ],

    analyzedAt: new Date().toISOString(),
  };
}
