
import React from "react";

const TYPE_LABELS = {
  INVESTIGATION: "Investigation",
  REMEDIATION: "Remediation",
  VALIDATION: "Validation",
  DOCUMENTATION: "Documentation",
};

function ResolutionStep({ action, onStatusChange }) {
  return (
    <article className="resolution-step">
      <div className="resolution-step-top">
        <div className="resolution-step-title">
          <span className={`resolution-type type-${action.type?.toLowerCase()}`}>
            {TYPE_LABELS[action.type] || action.type}
          </span>

          <h4>{action.title}</h4>
        </div>

        <span className={`resolution-priority priority-${action.priority?.toLowerCase()}`}>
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
          <strong>Supporting evidence</strong>
          <ul>
            {action.evidence.map((item, index) => (
              <li key={`${action.id}-evidence-${index}`}>
                {typeof item === "string"
                  ? item
                  : item.description || item.title || JSON.stringify(item)}
              </li>
            ))}
          </ul>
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
        </select>
      </div>
    </article>
  );
}

export default ResolutionStep;
