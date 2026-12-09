
const HYPOTHESIS_RULES = [
  {
    id: "database-connectivity",
    title: "Possible database connectivity or connection pool issue",
    classification: "Incident signal with supporting knowledge",

    incidentKeywords: [
      "database",
      "sql",
      "postgres",
      "postgresql",
      "mysql",
      "connection pool",
      "database connection",
      "db connection",
      "connection timeout",
      "connection failure",
    ],

    documentKeywords: [
      "database",
      "connection pool",
      "database connection",
      "pool exhaustion",
      "connection saturation",
      "sql connection",
      "database connectivity",
    ],

    missingEvidence: [
      "Database connection error logs for the incident period.",
      "Database availability and connection metrics.",
      "Application connection timeout or authentication errors.",
    ],

    nextAction:
      "Inspect database connectivity, connection pool metrics and application logs.",
  },

  {
    id: "payment-provider",
    title: "Possible payment provider outage or rate limiting",
    classification: "Incident signal with supporting knowledge",

    incidentKeywords: [
      "payment",
      "gateway",
      "transaction",
      "checkout",
      "billing",
      "refund",
      "payment provider",
    ],

    documentKeywords: [
      "payment provider",
      "payment gateway",
      "gateway timeout",
      "rate limiting",
      "rate limit",
      "transaction failure",
      "payment outage",
    ],

    missingEvidence: [
      "Payment provider status history for the incident period.",
      "Gateway API response codes and error logs.",
      "Transaction IDs and timestamps of failed requests.",
    ],

    nextAction:
      "Check payment provider availability and inspect failed gateway requests.",
  },

  {
    id: "authentication",
    title: "Possible authentication or authorization failure",
    classification: "Incident signal with supporting knowledge",

    incidentKeywords: [
      "authentication",
      "authorization",
      "login",
      "token",
      "password",
      "identity",
      "access denied",
      "session",
    ],

    documentKeywords: [
      "authentication",
      "authorization",
      "login failure",
      "token validation",
      "identity service",
      "access control",
      "session expiration",
    ],

    missingEvidence: [
      "Authentication service logs for the affected period.",
      "Token validation and expiration errors.",
      "Identity provider availability and response information.",
    ],

    nextAction:
      "Inspect authentication logs, token validation failures and identity provider health.",
  },

  {
    id: "network-connectivity",
    title: "Possible network or DNS connectivity issue",
    classification: "Incident signal with supporting knowledge",

    incidentKeywords: [
      "network",
      "dns",
      "firewall",
      "routing",
      "network timeout",
      "connectivity failure",
      "host unreachable",
    ],

    documentKeywords: [
      "network connectivity",
      "dns resolution",
      "firewall rules",
      "network timeout",
      "routing failure",
      "host unreachable",
    ],

    missingEvidence: [
      "DNS lookup results from the affected environment.",
      "Network connectivity test results.",
      "Firewall, routing and connection timeout logs.",
    ],

    nextAction:
      "Validate DNS resolution and network connectivity from the affected environment.",
  },

  {
    id: "deployment-regression",
    title: "Possible deployment-related regression",
    classification: "Jira-linked technical lead",

    incidentKeywords: [
      "deployment",
      "deployed",
      "release",
      "regression",
      "after deployment",
      "post release",
    ],

    documentKeywords: [
      "deployment",
      "release",
      "rollback",
      "production deployment",
      "release regression",
    ],

    missingEvidence: [
      "Deployment records and release identifier.",
      "Deployment timestamp compared with incident start time.",
      "Relevant code changes and application logs.",
    ],

    nextAction:
      "Retrieve deployment history and compare release timing with the incident.",
  },

  {
    id: "performance",
    title: "Possible application performance degradation",
    classification: "Incident signal with supporting knowledge",

    incidentKeywords: [
      "slow",
      "latency",
      "response time",
      "performance",
      "high response time",
      "timeout",
      "degraded",
    ],

    documentKeywords: [
      "application performance",
      "performance degradation",
      "response time",
      "latency",
      "slow requests",
      "performance monitoring",
    ],

    missingEvidence: [
      "Application response time metrics.",
      "CPU and memory utilization during the incident.",
      "Slow request traces and application performance logs.",
    ],

    nextAction:
      "Inspect application performance metrics and identify slow-running requests.",
  },
];

// ==========================================
// TEXT MATCHING
// ==========================================

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findMatches(text, keywords) {
  const normalizedText = normalizeText(text);

  return keywords.filter((keyword) => {
    const normalizedKeyword = normalizeText(keyword);

    // Phrase-aware matching avoids matching fragments
    // inside unrelated words.
    return ` ${normalizedText} `.includes(
      ` ${normalizedKeyword} `
    );
  });
}

function getIncidentText(incident) {
  return normalizeText([
    incident.summary,
    incident.description,
    ...(incident.labels || []),
    ...(incident.components || []).map(
      (component) => component.name
    ),
  ].filter(Boolean).join(" "));
}

function getDocumentText(document) {
  return normalizeText([
    document.title,
    document.content,
  ].filter(Boolean).join(" "));
}

// ==========================================
// SUPPORTING JIRA EVIDENCE
// ==========================================

function getLinkedIssueEvidence(linkedIssues, keywords) {
  return (linkedIssues || [])
    .filter((issue) =>
      findMatches(issue.summary, keywords).length > 0
    )
    .map((issue) => ({
      source: "Jira",
      reference: issue.key,
      detail: issue.summary,
    }));
}

// ==========================================
// HYPOTHESIS GENERATION
// ==========================================

export function generateHypotheses(evidence) {
  const hypotheses = [];

  const incident = evidence.incident || {};
  const linkedIssues = evidence.linkedIssues || [];

  // Only primary, strongly relevant documents are used.
  const documents = evidence.documents || [];

  const incidentText = getIncidentText(incident);

  for (const rule of HYPOTHESIS_RULES) {
    // 1. The incident itself must contain a matching signal.
    const incidentMatches = findMatches(
      incidentText,
      rule.incidentKeywords
    );

    if (!incidentMatches.length) {
      continue;
    }

    // 2. Find documents specifically supporting this hypothesis.
    const supportingDocuments = documents
      .map((document) => {
        const documentText = getDocumentText(document);

        const documentMatches = findMatches(
          documentText,
          rule.documentKeywords
        );

        return {
          document,
          documentMatches,
        };
      })
      .filter((item) => item.documentMatches.length > 0)
      .sort(
        (a, b) =>
          (b.document.relevanceScore || 0) -
          (a.document.relevanceScore || 0)
      );

    // 3. Deployment can also be supported by a matching
    // linked Jira engineering issue.
    const linkedEvidence =
      rule.id === "deployment-regression"
        ? getLinkedIssueEvidence(
            linkedIssues,
            rule.incidentKeywords
          )
        : [];

    // Do not generate a hypothesis without supporting evidence.
    if (!supportingDocuments.length && !linkedEvidence.length) {
      continue;
    }

    const jiraEvidence = [
      {
        source: "Jira",
        reference: incident.key,
        detail: incident.summary,
      },
      ...linkedEvidence,
    ];

    const confluenceEvidence = supportingDocuments.map(
      ({ document, documentMatches }) => ({
        source: "Confluence",
        reference: document.title,
        detail: `Supporting knowledge matched: ${documentMatches.join(", ")}`,
        relevanceScore: document.relevanceScore || 0,
      })
    );

    const supportingEvidence = [
      ...jiraEvidence,
      ...confluenceEvidence,
    ];

    // 4. Calculate a transparent evidence strength indicator.
    const evidenceStrength =
      incidentMatches.length >= 2 &&
      supportingDocuments.length >= 1
        ? "Moderate"
        : "Low";

    hypotheses.push({
      id: rule.id,
      title: rule.title,

      classification: rule.classification,

      evidenceStrength,

      supportingEvidence,

      matchedIncidentTerms: incidentMatches,

      supportingDocuments: supportingDocuments.map(
        ({ document }) => document.title
      ),

      missingEvidence: rule.missingEvidence,

      nextAction: rule.nextAction,

      status: "UNCONFIRMED",
    });
  }

  // Stronger evidence appears first.
  hypotheses.sort((a, b) => {
    const strength = {
      Moderate: 2,
      Low: 1,
    };

    return (
      strength[b.evidenceStrength] -
      strength[a.evidenceStrength]
    );
  });

  return hypotheses;
}
