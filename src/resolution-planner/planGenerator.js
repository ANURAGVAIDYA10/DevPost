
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
  const hypotheses = report?.hypotheses || [];

  hypotheses.forEach((hypothesis, index) => {
    const evidence = Array.isArray(hypothesis.supportingEvidence)
      ? hypothesis.supportingEvidence
      : [];

    const missingEvidence = Array.isArray(hypothesis.missingEvidence)
      ? hypothesis.missingEvidence
      : [];

    // Investigate each possible root cause.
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

    // Explicitly identify evidence gaps.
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
          evidence: [],
          sourceHypothesis: hypothesis.id || hypothesis.title || null,
        })
      );
    }
  });

  // Add validation only when a hypothesis exists.
  if (hypotheses.length > 0) {
    actions.push(
      createAction({
        id: "validate-recovery",
        title: "Validate incident recovery",
        description:
          "After an approved corrective action, verify service health and test the affected functionality.",
        type: ACTION_TYPES.VALIDATION,
        priority: "HIGH",
        expectedOutcome:
          "Confirm that the affected service is operating as expected.",
      })
    );
  }

  // Always include documentation.
  actions.push(
    createAction({
      id: "document-resolution",
      title: "Document investigation and resolution",
      description:
        "Record the confirmed root cause, evidence reviewed, actions taken and validation results.",
      type: ACTION_TYPES.DOCUMENTATION,
      priority: "MEDIUM",
      expectedOutcome:
        "Maintain an accurate record for future incident reviews and postmortems.",
    })
  );

  return actions;
}
