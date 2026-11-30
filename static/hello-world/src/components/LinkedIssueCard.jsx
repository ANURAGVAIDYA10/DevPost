import React from "react";

function LinkedIssueCard({ issue }) {
  return (
    <div className="linked-issue-card">

      <div className="linked-issue-header">

        <strong>{issue.key}</strong>

        <span>{issue.linkType}</span>

      </div>

      <p>{issue.summary}</p>

      <div className="linked-issue-meta">

        <span>{issue.issueType}</span>

        <span>{issue.priority}</span>

        <span>{issue.status}</span>

      </div>

    </div>
  );
}

export default LinkedIssueCard;