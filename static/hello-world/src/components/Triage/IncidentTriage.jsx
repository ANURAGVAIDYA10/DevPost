
import React, { useEffect, useState } from "react";

import {
  runIncidentTriage,
  approveIncidentTriage,
} from "../../services/triageService";

function IncidentTriage({ selectedIssue, onComplete }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState("");
  const [approvalMessage, setApprovalMessage] = useState("");
  const [decision, setDecision] = useState("PENDING");
  const [confirmApproval, setConfirmApproval] = useState(false);

  const issueKey = selectedIssue?.key || selectedIssue?.issueKey;

  // Reset when a different incident is selected.
  useEffect(() => {
    setResult(null);
    setError("");
    setApprovalMessage("");
    setDecision("PENDING");
    setConfirmApproval(false);
  }, [issueKey]);

  // ==========================================
  // RUN SMART TRIAGE
  // ==========================================

  const handleAnalyze = async () => {
    if (!issueKey) {
      setError("Select an incident before running triage.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setApprovalMessage("");
      setResult(null);
      setDecision("PENDING");
      setConfirmApproval(false);

      const response = await runIncidentTriage(issueKey);

      if (!response?.recommendations) {
        throw new Error("Triage returned no valid recommendations.");
      }

      setResult(response);
    } catch (err) {
      console.error("Incident triage failed:", err);
      setError(err.message || "Unable to analyze incident.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // APPROVE RECOMMENDATION
  // ==========================================

  const handleApprove = async () => {
    const recommendedPriority =
      result?.recommendations?.priority?.recommended;

    if (!issueKey || !recommendedPriority) {
      setError("No valid priority recommendation is available.");
      return;
    }

    try {
      setApproving(true);
      setError("");
      setApprovalMessage("");

      const response = await approveIncidentTriage(
        issueKey,
        recommendedPriority
      );

      if (!response?.success) {
        throw new Error("Jira did not confirm the priority update.");
      }

      setDecision("APPROVED");
      setConfirmApproval(false);

      setApprovalMessage(
        response.message || "Recommendation approved and applied to Jira."
      );

      // Notify the workflow controller.
      onComplete?.({
        issueKey,
        decision: "APPROVED",
        completed: true,
      });

    } catch (err) {
      console.error("Triage approval failed:", err);
      setError(err.message || "Unable to apply approved recommendation.");
    } finally {
      setApproving(false);
    }
  };

  // ==========================================
  // REJECT RECOMMENDATION
  // ==========================================

  const handleReject = () => {
    setDecision("REJECTED");
    setConfirmApproval(false);

    setApprovalMessage(
      "Recommendation rejected. No Jira fields were changed."
    );

    // Rejection is an explicit human decision and completes triage.
    onComplete?.({
      issueKey,
      decision: "REJECTED",
      completed: true,
    });
  };

  const recommendations = result?.recommendations;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="panel incident-triage">

      <div className="panel-header">
        <div>
          <h3>Smart Incident Triage</h3>
          <p>
            Evidence-based incident classification and recommendations
          </p>
        </div>

        <span className="triage-badge">TRIAGE</span>
      </div>

      {!issueKey && (
        <p>Select an incident from Recent Issues to begin triage.</p>
      )}

      {issueKey && (
        <div className="triage-issue">
          <strong>{issueKey}</strong>
          <span>
            {selectedIssue?.summary || "Selected incident"}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleAnalyze}
        disabled={!issueKey || loading || approving}
      >
        {loading ? "Analyzing incident..." : "Run Smart Triage"}
      </button>

      {error && (
        <div className="triage-error" role="alert">
          {error}
        </div>
      )}

      {approvalMessage && (
        <div className="triage-success">
          {approvalMessage}
        </div>
      )}

      {recommendations && (
        <div className="triage-results">

          <h4>Triage Recommendations</h4>

          <div className="triage-grid">

            <div className="triage-item">
              <span>Recommended Category</span>
              <strong>
                {recommendations.category?.recommended || "Not available"}
              </strong>
              <small>
                Confidence: {recommendations.category?.confidence ?? "N/A"}
              </small>
            </div>

            <div className="triage-item">
              <span>Recommended Team</span>
              <strong>
                {recommendations.assignment?.recommendedTeam || "Not available"}
              </strong>
              <small>
                {recommendations.assignment?.reason || ""}
              </small>
            </div>

            <div className="triage-item">
              <span>Current Priority</span>
              <strong>
                {recommendations.priority?.current || "Not available"}
              </strong>
            </div>

            <div className="triage-item">
              <span>Recommended Priority</span>
              <strong>
                {recommendations.priority?.recommended || "Not available"}
              </strong>
              <small>
                {recommendations.priority?.reason || ""}
              </small>
            </div>

          </div>

          {/* MATCHED EVIDENCE */}

          <div className="triage-evidence">
            <h4>Matched Evidence</h4>

            {recommendations.evidence?.matchedKeywords?.length > 0 ? (
              <div className="triage-keywords">
                {recommendations.evidence.matchedKeywords.map(
                  (keyword) => (
                    <span key={keyword}>{keyword}</span>
                  )
                )}
              </div>
            ) : (
              <p>No matching keywords found.</p>
            )}
          </div>

          {/* HUMAN APPROVAL */}

          <div className="triage-approval">

            <h4>Human Approval Workflow</h4>

            {decision === "PENDING" && (
              <>
                <p>
                  Review the recommendations before applying
                  any changes to Jira.
                </p>

                {!confirmApproval ? (
                  <div className="triage-actions">

                    <button
                      type="button"
                      onClick={() => setConfirmApproval(true)}
                      disabled={approving}
                    >
                      Approve Recommendation
                    </button>

                    <button
                      type="button"
                      onClick={handleReject}
                      disabled={approving}
                    >
                      Reject
                    </button>

                  </div>
                ) : (
                  <div className="triage-confirmation">

                    <strong>Confirm priority update</strong>

                    <p>
                      You are approving a change to{" "}
                      <strong>
                        {recommendations.priority?.recommended}
                      </strong>{" "}
                      for {issueKey}.
                    </p>

                    <div className="triage-actions">

                      <button
                        type="button"
                        onClick={handleApprove}
                        disabled={approving}
                      >
                        {approving
                          ? "Applying..."
                          : "Confirm and Update Jira"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmApproval(false)}
                        disabled={approving}
                      >
                        Cancel
                      </button>

                    </div>
                  </div>
                )}
              </>
            )}

            {decision === "APPROVED" && (
              <div className="approval-approved">
                <strong>Approved and applied to Jira</strong>
                <p>
                  The recommended priority was successfully updated.
                </p>
              </div>
            )}

            {decision === "REJECTED" && (
              <div className="approval-rejected">
                <strong>Recommendation rejected</strong>
                <p>No Jira changes were made.</p>
              </div>
            )}

          </div>

          {/* WARNINGS */}

          <div className="triage-warnings">
            <h4>Important Notes</h4>

            <ul>
              {(recommendations.warnings || []).map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </div>

        </div>
      )}

    </div>
  );
}

export default IncidentTriage;
