
function formatEvidence(items = []) {
  return items.map((item) => {
    if (typeof item === "string") {
      return item;
    }

    if (item && typeof item === "object") {
      const parts = [];

      if (item.source) parts.push(`Source: ${item.source}`);
      if (item.reference) parts.push(`Reference: ${item.reference}`);
      if (item.detail) parts.push(item.detail);

      return parts.length
        ? parts.join(" — ")
        : JSON.stringify(item);
    }

    return String(item);
  });
}

export function generatePostmortemSections(data) {
  const incident = data.incident || {};
  const rca = data.rcaReport || {};
  const evidence = data.evidence || {};
  const resolutionPlan = data.resolutionPlan || {};

  const hypotheses = rca.hypotheses || [];
  const actions = resolutionPlan.actions || [];

  const conclusion = rca.conclusion;

  const conclusionMessage =
    typeof conclusion === "string"
      ? conclusion
      : conclusion?.message ||
        "The available evidence is insufficient to confirm a root cause.";

  const conclusionStatus =
    typeof conclusion === "object"
      ? conclusion?.status || "ROOT_CAUSE_UNDETERMINED"
      : conclusion || "ROOT_CAUSE_UNDETERMINED";

  const timeline = [...(data.timeline || [])].sort(
    (a, b) =>
      new Date(a.timestamp).getTime() -
      new Date(b.timestamp).getTime()
  );

  const completedActions = actions.filter(
    (action) => action.status === "COMPLETED"
  );

  const pendingActions = actions.filter(
    (action) => action.status !== "COMPLETED"
  );

  const preventiveActions = actions
    .filter((action) =>
      ["INVESTIGATION", "VALIDATION", "DOCUMENTATION"].includes(
        action.type
      )
    )
    .map((action) => ({
      title: action.title,
      description: action.description,
      priority: action.priority,
      status: action.status,
    }));

  return {
    incidentSummary: {
      issueKey: incident.key,
      title: incident.summary,
      description:
        evidence.incident?.description ||
        "No description available.",
      priority: incident.priority,
      status: incident.status,
      issueType: incident.issueType,
      created: incident.created,
      updated: incident.updated,
    },

    impact: {
      description:
        "Business impact has not yet been independently verified.",
      linkedIssueCount: data.linkedIssues?.length || 0,
    },

    timeline: timeline.map((event) => ({
      timestamp: event.timestamp,
      title: event.title,
      description: event.description,
      author: event.author,
      source: event.source,
      issueKey: event.issueKey,
    })),

    rootCause: {
      conclusion: conclusionStatus,
      conclusionMessage,
      confirmed: hypotheses
        .filter(
          (item) =>
            String(item.classification || "").toLowerCase() ===
            "confirmed"
        )
        .map((item) => ({
          title: item.title,
          evidence: formatEvidence(item.supportingEvidence),
        })),
      hypotheses: hypotheses.map((item) => ({
        title: item.title,
        classification: item.classification,
        supportingEvidence: formatEvidence(
          item.supportingEvidence
        ),
        missingEvidence: formatEvidence(
          item.missingEvidence
        ),
      })),
    },

    resolution: {
      completedActions: completedActions.map((action) => ({
        title: action.title,
        description: action.description,
        expectedOutcome: action.expectedOutcome,
      })),
      pendingActions: pendingActions.map((action) => ({
        title: action.title,
        status: action.status,
      })),
      message: actions.length
        ? null
        : "No resolution plan has been generated for this incident yet.",
    },

    lessonsLearned: [
      "Review the incident timeline to identify detection and response gaps.",
      "Validate root-cause hypotheses against supporting evidence.",
      "Review outstanding resolution actions before closing the incident.",
    ],

    preventiveActions:
      preventiveActions.length
        ? preventiveActions
        : [],

    metadata: {
      generatedAt: new Date().toISOString(),
      timelineEventCount: timeline.length,
      evidenceDocumentCount:
        evidence.documents?.length || 0,
      linkedIssueCount: data.linkedIssues?.length || 0,
    },
  };
}
