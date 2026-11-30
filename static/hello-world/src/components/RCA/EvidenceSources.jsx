import React from "react";

function EvidenceSources({ sources }) {
  return (
    <section className="rca-section">

      <h4>Evidence Sources</h4>

      <div className="rca-source-grid">

        <div className="rca-source-card">
          <strong>
            {sources.linkedIssues ?? 0}
          </strong>
          <span>Linked Jira issues</span>
        </div>

        <div className="rca-source-card">
          <strong>
            {sources.confluenceDocuments ?? 0}
          </strong>
          <span>Confluence documents</span>
        </div>

      </div>

    </section>
  );
}

export default EvidenceSources;