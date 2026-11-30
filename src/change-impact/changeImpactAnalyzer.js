
 // ==========================================
 // CHANGE IMPACT ANALYZER
 // ==========================================

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "this",
  "that", "are", "was", "were", "has", "have",
  "had", "into", "after", "before", "when",
  "where", "what", "which", "will", "would",
  "could", "should", "can", "not", "but",
  "its", "our", "their", "there", "then",
  "been", "being", "all", "any", "some",
  "issue", "task", "bug", "story",
  "doc", "paragraph", "text", "content", "node",
"issue", "jira", "project", "description"
]);

// ==========================================
// TEXT NORMALIZATION
// ==========================================

function tokenize(text) {
  return [...new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .map(word => word.trim())
      .filter(word => word.length > 2 && !STOP_WORDS.has(word))
  )];
}

function getText(issue) {
  return [
    issue.summary,
    issue.description,
    ...(issue.labels || []),
    ...(issue.components || []).map(item => item.name)
  ].filter(Boolean).join(" ");
}

// ==========================================
// COMPONENT MATCHING
// ==========================================

function getComponentMatches(source, candidate) {
  const sourceComponents = (source.components || [])
    .map(item => item.name.toLowerCase());

  const candidateComponents = (candidate.components || [])
    .map(item => item.name.toLowerCase());

  return sourceComponents.filter(component =>
    candidateComponents.includes(component)
  );
}

// ==========================================
// LABEL MATCHING
// ==========================================

function getLabelMatches(source, candidate) {
  const sourceLabels = (source.labels || [])
    .map(label => label.toLowerCase());

  const candidateLabels = (candidate.labels || [])
    .map(label => label.toLowerCase());

  return sourceLabels.filter(label =>
    candidateLabels.includes(label)
  );
}

// ==========================================
// KEYWORD MATCHING
// ==========================================

function getKeywordMatches(source, candidate) {
  const sourceWords = tokenize(getText(source));
  const candidateWords = new Set(tokenize(getText(candidate)));

  return sourceWords.filter(word => candidateWords.has(word));
}

// ==========================================
// RISK SCORING
// ==========================================

function calculateImpact(source, candidate, linkedIssueKeys) {
  const componentMatches = getComponentMatches(source, candidate);
  const labelMatches = getLabelMatches(source, candidate);
  const keywordMatches = getKeywordMatches(source, candidate);

  const isDirectlyLinked = linkedIssueKeys.has(candidate.key);

  let score = 0;

  // Direct Jira issue relationship
  if (isDirectlyLinked) {
    score += 50;
  }

  // Shared components
  score += Math.min(componentMatches.length * 25, 50);

  // Shared labels
  score += Math.min(labelMatches.length * 15, 30);

  // Shared descriptive keywords
  score += Math.min(keywordMatches.length * 3, 20);

  score = Math.min(score, 100);

  let riskLevel = "LOW";

  if (score >= 70) {
    riskLevel = "HIGH";
  } else if (score >= 35) {
    riskLevel = "MEDIUM";
  }

  const reasons = [];

  if (isDirectlyLinked) {
    reasons.push("Directly linked to the source Jira issue.");
  }

  if (componentMatches.length) {
    reasons.push(
      `Shared components: ${componentMatches.join(", ")}.`
    );
  }

  if (labelMatches.length) {
    reasons.push(
      `Shared labels: ${labelMatches.join(", ")}.`
    );
  }

  if (keywordMatches.length) {
    reasons.push(
      `Shared keywords: ${keywordMatches.slice(0, 8).join(", ")}.`
    );
  }

  if (!reasons.length) {
    reasons.push("No strong matching evidence was identified.");
  }

    return {
    key: candidate.key,
    summary: candidate.summary,
    project: candidate.project || {
      key: candidate.key?.split("-")[0] || null,
    },
    issueType: candidate.issueType,
    status: candidate.status,
    priority: candidate.priority,
    score,
    riskLevel,
    directlyLinked: isDirectlyLinked,
    evidence: {
      componentMatches,
      labelMatches,
      keywordMatches: keywordMatches.slice(0, 10),
    },
    reasons,
  };
}

// ==========================================
// MAIN ANALYSIS
// ==========================================

export function analyzeChangeImpact(collectedData) {
  if (!collectedData?.success || !collectedData.sourceIssue) {
    throw new Error("Valid collected Jira evidence is required.");
  }

  const source = collectedData.sourceIssue;

  const linkedIssues = collectedData.linkedIssues || [];
  const projectIssues = collectedData.projectIssues || [];

  const linkedIssueKeys = new Set(
    linkedIssues.map(issue => issue.key)
  );

  // Merge linked issues and project issues without duplicates.
  const candidateMap = new Map();

  for (const issue of linkedIssues) {
    if (issue.key && issue.key !== source.key) {
      candidateMap.set(issue.key, {
        ...issue,
        components: issue.components || [],
        labels: issue.labels || [],
        description: issue.description || "",
      });
    }
  }

  for (const issue of projectIssues) {
    if (issue.key && issue.key !== source.key) {
      candidateMap.set(issue.key, issue);
    }
  }

  // Analyze every candidate.
  const affectedIssues = [...candidateMap.values()]
    .map(candidate =>
      calculateImpact(source, candidate, linkedIssueKeys)
    )
    .sort((a, b) => b.score - a.score);

  const highRiskCount = affectedIssues.filter(
    issue => issue.riskLevel === "HIGH"
  ).length;

  const mediumRiskCount = affectedIssues.filter(
    issue => issue.riskLevel === "MEDIUM"
  ).length;

  const lowRiskCount = affectedIssues.filter(
    issue => issue.riskLevel === "LOW"
  ).length;

  // Calculate overall assessment.
  const directlyLinkedCount = affectedIssues.filter(
    issue => issue.directlyLinked
  ).length;

  let overallRisk = "LOW";

  if (highRiskCount > 0) {
    overallRisk = "HIGH";
  } else if (mediumRiskCount > 0) {
    overallRisk = "MEDIUM";
  }

  const affectedComponents = [
    ...new Set(
      affectedIssues.flatMap(issue =>
        issue.evidence.componentMatches
      )
    ),
  ];

  return {
    success: true,

    sourceIssue: {
      key: source.key,
      summary: source.summary,
      issueType: source.issueType,
      status: source.status,
      priority: source.priority,
      project: source.project,
      components: source.components,
    },

    assessment: {
      overallRisk,
      totalAnalyzed: affectedIssues.length,
      highRiskCount,
      mediumRiskCount,
      lowRiskCount,
      directlyLinkedCount,
      affectedComponents,
    },

    affectedIssues,

    methodology: {
      type: "Deterministic evidence-based scoring",
      scoring: {
        directLink: 50,
        sharedComponent: 25,
        sharedLabel: 15,
        sharedKeyword: 3,
      },
      thresholds: {
        high: "70-100",
        medium: "35-69",
        low: "0-34",
      },
    },

    warnings: [
      "Risk scores indicate evidence similarity, not confirmed causation.",
      "Shared keywords alone do not prove that an issue will be affected.",
      "Issues outside the retrieved project issue set may not be represented.",
      "The assessment does not replace a human change review.",
    ],

    analyzedAt: new Date().toISOString(),
  };
}
