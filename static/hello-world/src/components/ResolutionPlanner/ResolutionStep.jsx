
import React from "react";

const TYPE_LABELS = {
  INVESTIGATION: "Investigation",
  REMEDIATION: "Remediation",
  VALIDATION: "Validation",
  DOCUMENTATION: "Documentation",
};

function formatSource(source) {
  if (!source) return "Evidence";

  const normalized = String(source).toLowerCase();

  if (normalized.includes("jira")) return "Jira";
  if (normalized.includes("confluence")) return "Confluence";

  return source;
}

function EvidenceItem({ item }) {
  // Support evidence returned as a plain string.
  if (typeof item === "string") {
    return (
      <div className="evidence-card">
        <div className="evidence-card-description">
          {item}
        </div>
      </div>
    );
  }

  if (!item || typeof item !== "object") {
    return null;
  }

  const source = formatSource(item.source);

  const description =
    item.detail ||
    item.description ||
    item.title ||
    "Supporting evidence";

  const reference = item.reference || item.key;
  const relevanceScore = item.relevanceScore;

  return (
    <div className="evidence-card">
      <div className="evidence-card-content">
        <p className="evidence-card-description">
          {description}
        </p>

        <div className="evidence-card-meta">
          <span
            className={`evidence-source-badge evidence-source-${String(
              source
            ).toLowerCase()}`}
          >
            {source}
          </span>

          {reference && (
            <span className="evidence-reference">
              {reference}
            </span>
          )}

          {relevanceScore !== undefined &&
            relevanceScore !== null && (
              <span className="evidence-relevance">
                Relevance: {relevanceScore}
              </span>
            )}
        </div>
      </div>
    </div>
  );
}

function ResolutionStep({ action, onStatusChange }) {
  return (
    <article className="resolution-step">
      <div className="resolution-step-top">
        <div className="resolution-step-title">
          <span
            className={`resolution-type type-${action.type?.toLowerCase()}`}
          >
            {TYPE_LABELS[action.type] || action.type}
          </span>

          <h4>{action.title}</h4>
        </div>

        <span
          className={`resolution-priority priority-${action.priority?.toLowerCase()}`}
        >
          {action.priority}
        </span>
      </div>

      <p className="resolution-description">
        {action.description}
      </p>

      {action.expectedOutcome && (
        <div className="resolution-outcome">
          <strong>Expected outcome</strong>
          <p>{action.expectedOutcome}</p>
        </div>
      )}

      {action.evidence?.length > 0 && (
        <div className="resolution-evidence">
          <div className="resolution-evidence-header">
            <div>
              <strong>Supporting Evidence</strong>
              <span>
                {action.evidence.length} evidence{" "}
                {action.evidence.length === 1 ? "source" : "sources"}
              </span>
            </div>
          </div>

          <div className="resolution-evidence-list">
            {action.evidence.map((item, index) => (
              <EvidenceItem
                key={`${action.id}-evidence-${index}`}
                item={item}
              />
            ))}
          </div>
        </div>
      )}

      {action.requiresApproval && (
        <div className="resolution-approval-notice">
          <span>🔒</span>
          Remediation requires human approval before execution.
        </div>
      )}

      <div className="resolution-step-footer">
        <label htmlFor={`status-${action.id}`}>
          Action status
        </label>

        <select
          id={`status-${action.id}`}
          value={action.status}
          onChange={(event) =>
            onStatusChange(action.id, event.target.value)
          }
        >
          <option value="PENDING">Pending</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="BLOCKED">Blocked</option>
        </select>
      </div>
    </article>
  );
}

export default ResolutionStep;
