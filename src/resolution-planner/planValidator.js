
export function validateResolutionPlanRequest(issueKey, rcaReport) {
  if (!issueKey || !/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
    throw new Error("A valid Jira issue key is required.");
  }

  if (!rcaReport || typeof rcaReport !== "object") {
    throw new Error("A valid RCA report is required.");
  }

  if (
    !Array.isArray(rcaReport.hypotheses) &&
    !rcaReport.incident &&
    !rcaReport.conclusion
  ) {
    throw new Error(
      "The RCA report does not contain sufficient information to generate a plan."
    );
  }

  if (
    rcaReport.incident?.key &&
    rcaReport.incident.key !== issueKey
  ) {
    throw new Error(
      "The RCA report does not belong to the selected incident."
    );
  }

  if (
    Array.isArray(rcaReport.hypotheses) &&
    rcaReport.hypotheses.length > 20
  ) {
    throw new Error("The RCA report contains too many hypotheses.");
  }

  return true;
}
