
import React from "react";

function SimilarIncidentCard({ incident }) {
  return (
    <div className="similar-incident-card">
      <div className="similar-incident-top">
        <div>
          <a
            className="similar-incident-key"
            href={`/browse/${incident.key}`}
            target="_blank"
            rel="noreferrer"
          >
            {incident.key}
          </a>

          <h4>{incident.summary}</h4>
        </div>

        <div className="similarity-score">
          <strong>{incident.similarityScore}%</strong>
          <span>Match</span>
        </div>
      </div>

      <div className="similar-incident-meta">
        <span>Status: {incident.status}</span>
        <span>Priority: {incident.priority}</span>
        <span>Type: {incident.issueType}</span>
      </div>

      {incident.matchingReasons?.length > 0 && (
        <div className="similarity-reasons">
          <strong>Why it matches</strong>
          <ul>
            {incident.matchingReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      {incident.resolution && (
        <div className="similar-incident-resolution">
          <strong>Previous resolution:</strong>
          <p>{incident.resolution}</p>
        </div>
      )}
    </div>
  );
}

export default SimilarIncidentCard;
