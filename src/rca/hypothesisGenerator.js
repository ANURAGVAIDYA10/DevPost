
function containsAny(text, keywords) {
  const normalized = String(text || "").toLowerCase();

  return keywords.some((keyword) =>
    normalized.includes(keyword)
  );
}

export function generateHypotheses(evidence) {
  const hypotheses = [];

  const linkedIssues = evidence.linkedIssues || [];
  const documents = evidence.documents || [];

  const issueText = linkedIssues
    .map((issue) => `${issue.summary} ${issue.key}`)
    .join(" ");

  const knowledgeText = documents
    .map((doc) => `${doc.title} ${doc.content}`)
    .join(" ");

  // Hypothesis 1: Deployment-related regression.
  const deploymentIssue = linkedIssues.find((issue) =>
    containsAny(issue.summary, [
      "deployment",
      "deployed",
      "release",
      "regression",
    ])
  );

  if (deploymentIssue) {
    hypotheses.push({
      id: "deployment-regression",
      title: "Possible deployment-related regression",
      classification: "Unverified lead",
      supportingEvidence: [
        {
          source: "Jira",
          reference: deploymentIssue.key,
          detail: deploymentIssue.summary,
        },
      ],
      missingEvidence: [
        "Actual deployment records and release identifier.",
        "Deployment timestamp compared with incident start time.",
        "Relevant code changes and application logs.",
      ],
      nextAction:
        "Retrieve deployment history and compare release timing with the incident.",
    });
  }

  // Hypothesis 2: Database connection pool exhaustion.
  if (
    containsAny(knowledgeText, [
      "connection pool",
      "pool exhaustion",
      "database connections",
    ])
  ) {
    const source = documents.find((doc) =>
      containsAny(
        `${doc.title} ${doc.content}`,
        ["connection pool", "pool exhaustion", "database connections"]
      )
    );

    hypotheses.push({
      id: "database-pool-exhaustion",
      title: "Possible database connection pool exhaustion",
      classification: "Historical precedent or knowledge-based hypothesis",
      supportingEvidence: [
        {
          source: "Confluence",
          reference: source?.title || "Knowledge document",
          detail:
            "Retrieved knowledge discusses database connection pool exhaustion.",
        },
      ],
      missingEvidence: [
        "Current database connection pool utilization.",
        "Active and long-running query information.",
        "Application logs showing connection acquisition failures.",
      ],
      nextAction:
        "Inspect current database connection metrics and application logs.",
    });
  }

  // Hypothesis 3: Payment provider outage or rate limiting.
  if (
    containsAny(knowledgeText, [
      "provider outage",
      "payment provider",
      "rate limiting",
      "rate limit",
    ])
  ) {
    const source = documents.find((doc) =>
      containsAny(
        `${doc.title} ${doc.content}`,
        ["provider outage", "payment provider", "rate limiting", "rate limit"]
      )
    );

    hypotheses.push({
      id: "payment-provider",
      title: "Possible payment provider outage or rate limiting",
      classification: "Knowledge-based hypothesis",
      supportingEvidence: [
        {
          source: "Confluence",
          reference: source?.title || "Knowledge document",
          detail:
            "Retrieved troubleshooting knowledge identifies provider availability or rate limiting as possible causes.",
        },
      ],
      missingEvidence: [
        "Payment provider status history for the incident period.",
        "Gateway API response codes and error logs.",
        "Transaction IDs and timestamps of failed requests.",
      ],
      nextAction:
        "Check provider status and inspect failed gateway requests.",
    });
  }

  // Hypothesis 4: Network or DNS connectivity.
  if (
    containsAny(knowledgeText, [
      "network connectivity",
      "dns resolution",
      "network restrictions",
      "connection timeout",
    ])
  ) {
    const source = documents.find((doc) =>
      containsAny(
        `${doc.title} ${doc.content}`,
        [
          "network connectivity",
          "dns resolution",
          "network restrictions",
          "connection timeout",
        ]
      )
    );

    hypotheses.push({
      id: "network-connectivity",
      title: "Possible network or DNS connectivity issue",
      classification: "Knowledge-based hypothesis",
      supportingEvidence: [
        {
          source: "Confluence",
          reference: source?.title || "Knowledge document",
          detail:
            "Retrieved troubleshooting knowledge identifies network or DNS problems as possible causes.",
        },
      ],
      missingEvidence: [
        "DNS lookup results from the application environment.",
        "Network connectivity test results.",
        "Gateway connection timeout logs.",
      ],
      nextAction:
        "Validate DNS resolution and connectivity from the affected application environment.",
    });
  }

  return hypotheses;
}
