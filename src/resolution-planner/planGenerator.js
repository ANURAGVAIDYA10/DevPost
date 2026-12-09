
const ACTION_TYPES = {
  INVESTIGATION: "INVESTIGATION",
  REMEDIATION: "REMEDIATION",
  VALIDATION: "VALIDATION",
  DOCUMENTATION: "DOCUMENTATION",
};

function createAction({
  id,
  title,
  description,
  type,
  priority,
  expectedOutcome,
  evidence = [],
  sourceHypothesis = null,
}) {
  return {
    id,
    title,
    description,
    type,
    priority,
    expectedOutcome,
    evidence,
    sourceHypothesis,
    status: "PENDING",
    requiresApproval: type === ACTION_TYPES.REMEDIATION,
  };
}

export function generateResolutionActions(report) {
  const actions = [];
  const hypotheses = Array.isArray(report?.hypotheses)
    ? report.hypotheses
    : [];

  // 1. INVESTIGATION ACTIONS
  hypotheses.forEach((hypothesis, index) => {
    const evidence = Array.isArray(hypothesis.supportingEvidence)
      ? hypothesis.supportingEvidence
      : [];

    const missingEvidence = Array.isArray(hypothesis.missingEvidence)
      ? hypothesis.missingEvidence
      : [];

    actions.push(
      createAction({
        id: `investigate-${index + 1}`,
        title: `Investigate: ${hypothesis.title || "Potential root cause"}`,
        description:
          hypothesis.nextAction ||
          "Collect additional evidence to verify this hypothesis.",
        type: ACTION_TYPES.INVESTIGATION,
        priority: index === 0 ? "HIGH" : "MEDIUM",
        expectedOutcome:
          "Determine whether the hypothesis is supported by verifiable evidence.",
        evidence,
        sourceHypothesis: hypothesis.id || hypothesis.title || null,
      })
    );

    if (missingEvidence.length > 0) {
      actions.push(
        createAction({
          id: `evidence-${index + 1}`,
          title: `Collect missing evidence: ${hypothesis.title || "Investigation"}`,
          description: missingEvidence.join("; "),
          type: ACTION_TYPES.INVESTIGATION,
          priority: "MEDIUM",
          expectedOutcome:
            "Collect the missing logs, metrics, records or other evidence needed for verification.",
          sourceHypothesis: hypothesis.id || hypothesis.title || null,
        })
      );
    }
  });

  // 2. REMEDIATION ACTIONS
  hypotheses.forEach((hypothesis, index) => {
    const remediation = hypothesis.remediation ||
      hypothesis.recommendedFix ||
      hypothesis.nextAction;

    if (remediation) {
      actions.push(
        createAction({
          id: `remediation-${index + 1}`,
          title: `Remediate: ${hypothesis.title || "Root cause"}`,
          description: remediation,
          type: ACTION_TYPES.REMEDIATION,
          priority: "HIGH",
          expectedOutcome:
            "Apply an approved corrective action to address the identified root cause.",
          evidence: Array.isArray(hypothesis.supportingEvidence)
            ? hypothesis.supportingEvidence
            : [],
          sourceHypothesis: hypothesis.id || hypothesis.title || null,
        })
      );
    }
  });

  // Fallback when RCA does not provide remediation recommendations.
  if (hypotheses.length === 0) {
    actions.push(
      createAction({
        id: "investigate-root-cause",
        title: "Investigate the incident root cause",
        description:
          "Review incident logs, monitoring data, affected components and recent changes to identify the root cause.",
        type: ACTION_TYPES.INVESTIGATION,
        priority: "HIGH",
        expectedOutcome:
          "Identify and verify the actual root cause before applying a fix.",
      })
    );

    actions.push(
      createAction({
        id: "remediation-pending-analysis",
        title: "Prepare corrective action",
        description:
          "After identifying the root cause, define and obtain approval for the appropriate corrective action.",
        type: ACTION_TYPES.REMEDIATION,
        priority: "HIGH",
        expectedOutcome:
          "Prepare an approved corrective action based on verified findings.",
      })
    );
  }

  // 3. VALIDATION ACTION
  actions.push(
    createAction({
      id: "validate-recovery",
      title: "Validate incident recovery",
      description:
        "After corrective actions, verify service health, review monitoring metrics and test the affected functionality.",
      type: ACTION_TYPES.VALIDATION,
      priority: "HIGH",
      expectedOutcome:
        "Confirm that the affected service is operating normally and the incident symptoms are resolved.",
    })
  );

  // 4. DOCUMENTATION ACTION
  actions.push(
    createAction({
      id: "document-resolution",
      title: "Document investigation and resolution",
      description:
        "Record the confirmed root cause, evidence reviewed, corrective actions taken and validation results.",
      type: ACTION_TYPES.DOCUMENTATION,
      priority: "MEDIUM",
      expectedOutcome:
        "Maintain an accurate record for future incident reviews and postmortems.",
    })
  );

  return actions;
}
