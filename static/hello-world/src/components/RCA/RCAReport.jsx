import React from "react";

import EvidenceSources from "./EvidenceSources";
import KnowledgeDocuments from "./KnowledgeDocuments";
import HypothesisCard from "./HypothesisCard";

function RCAReport({ report }) {
  const incident = report.incident || {};
  const sources = report.evidenceSources || {};
  const documents = report.knowledgeDocuments || [];
  const hypotheses = report.hypotheses || [];

  return (
    <div className="rca-results">

      <div className="rca-heading">

        <h3>Root Cause Analysis</h3>

        <span className="coming-soon">
          Investigation Report
        </span>

      </div>

      <section className="rca-section">

        <h4>Incident Overview</h4>

        <p>
          <strong>Key:</strong> {incident.key}
        </p>

        <p>
          <strong>Summary:</strong> {incident.summary}
        </p>

        <p>
          <strong>Status:</strong> {incident.status}
        </p>

        <p>
          <strong>Priority:</strong> {incident.priority}
        </p>

      </section>

      <EvidenceSources sources={sources} />

      <KnowledgeDocuments documents={documents} />

      <section className="rca-section">

        <h4>Potential Root Causes</h4>

        {hypotheses.length > 0 ? (

          <div className="rca-hypotheses">

            {hypotheses.map((item, index) => (
              <HypothesisCard
                key={item.id || `${item.title}-${index}`}
                item={item}
                index={index}
              />
            ))}

          </div>

        ) : (

          <p>
            No evidence-backed hypotheses were generated.
          </p>

        )}

      </section>

      <div className="rca-conclusion">

        <h4>Investigation Conclusion</h4>

        <span className="hypothesis-status">
          Root Cause Undetermined
        </span>

        <p>
          {report.conclusion?.message ||
            "Further investigation is required."}
        </p>

      </div>

      {report.generatedAt && (
        <p className="rca-timestamp">
          Generated:{" "}
          {new Date(report.generatedAt).toLocaleString()}
        </p>
      )}

    </div>
  );
}

export default RCAReport;