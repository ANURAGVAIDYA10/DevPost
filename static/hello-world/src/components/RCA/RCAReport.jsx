
import React, { useState } from "react";

import EvidenceSources from "./EvidenceSources";
import HypothesisCard from "./HypothesisCard";

function RelatedKnowledge({ documents = [] }) {
  const [expanded, setExpanded] = useState(false);

  if (!documents.length) {
    return null;
  }

  return (
    <section className="rca-section rca-related-knowledge">
      <button
        type="button"
        className="rca-related-toggle"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
      >
        <span>
          <strong>Related Knowledge</strong>
          <small>
            {documents.length} additional document
            {documents.length === 1 ? "" : "s"} with weaker matches
          </small>
        </span>

        <span className="rca-toggle-icon">
          {expanded ? "−" : "+"}
        </span>
      </button>

      {expanded && (
        <div className="rca-related-list">
          {documents.map((document) => (
            <article
              className="rca-related-card"
              key={document.id || document.title}
            >
              <div className="rca-related-card-top">
                <strong>{document.title}</strong>

                <span className="rca-match-score">
                  Match score: {document.relevanceScore ?? 0}
                </span>
              </div>

              <p>{document.matchReason || "Partial keyword match."}</p>

              {document.matchedTerms?.length > 0 && (
                <div className="rca-match-terms">
                  {document.matchedTerms.map((term) => (
                    <span key={term}>{term}</span>
                  ))}
                </div>
              )}

              <small>
                Confluence · {document.spaceKey || "Knowledge Base"}
              </small>

              {document.url && (
                <a
                  href={document.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rca-document-link"
                >
                  Open document ↗
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function KnowledgeMatchDetails({ documents = [] }) {
  if (!documents.length) {
    return (
      <div className="rca-knowledge-empty">
        <span>⌕</span>
        <strong>No strongly relevant knowledge found</strong>
        <p>
          No Confluence document met the relevance criteria for this
          incident. The RCA will rely on available Jira evidence.
        </p>
      </div>
    );
  }

  return (
    <div className="rca-knowledge-match-details">
      {documents.map((document) => (
        <div
          className="rca-knowledge-match"
          key={document.id || document.title}
        >
          <div className="rca-knowledge-match-heading">
            <strong>{document.title}</strong>
            <span>
              Relevance score: {document.relevanceScore ?? 0}
            </span>
          </div>

          <p>
            {document.matchReason || "Matched incident-related content."}
          </p>

          {document.matchedTerms?.length > 0 && (
            <div className="rca-match-terms">
              {document.matchedTerms.map((term) => (
                <span key={term}>{term}</span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function RCAReport({ report }) {
  const incident = report.incident || {};
  const sources = report.evidenceSources || {};
  const documents = report.knowledgeDocuments || [];
  const relatedDocuments = report.relatedKnowledgeDocuments || [];
  const hypotheses = report.hypotheses || [];

  const hasPotentialLeads = hypotheses.length > 0;

  return (
    <div className="rca-results">
      <div className="rca-heading">
        <div>
          <span className="rca-report-eyebrow">
            INCIDENT INTELLIGENCE
          </span>
          <h3>Root Cause Analysis</h3>
          <p>
            Evidence-backed investigation for {incident.key || "selected issue"}
          </p>
        </div>

        <span className="coming-soon">
          Investigation Report
        </span>
      </div>

      {/* INCIDENT OVERVIEW */}
      <section className="rca-section rca-incident-overview">
        <h4>Incident Overview</h4>

        <div className="rca-overview-grid">
          <div>
            <span>Issue Key</span>
            <strong>{incident.key || "Unknown"}</strong>
          </div>

          <div>
            <span>Status</span>
            <strong>{incident.status || "Unknown"}</strong>
          </div>

          <div>
            <span>Priority</span>
            <strong>{incident.priority || "Unknown"}</strong>
          </div>

          <div>
            <span>Issue Type</span>
            <strong>{incident.issueType || "Unknown"}</strong>
          </div>
        </div>

        <div className="rca-incident-summary">
          <span>Incident Summary</span>
          <p>{incident.summary || "No summary available."}</p>
        </div>
      </section>

      {/* EVIDENCE SOURCES */}
      <EvidenceSources sources={sources} />

      {/* PRIMARY KNOWLEDGE */}
      <section className="rca-section">
        <div className="rca-section-title-row">
          <div>
            <h4>Relevant Knowledge</h4>
            <p>
              Documents matching the incident's actual keywords.
            </p>
          </div>

          <span className="rca-section-count">
            {documents.length} relevant
          </span>
        </div>

        <KnowledgeMatchDetails documents={documents} />
      </section>

      {/* SECONDARY KNOWLEDGE */}
      <RelatedKnowledge documents={relatedDocuments} />

      {/* ROOT CAUSE HYPOTHESES */}
      <section className="rca-section">
        <div className="rca-section-title-row">
          <div>
            <h4>Potential Root Causes</h4>
            <p>
              Investigation leads based on the retrieved evidence.
            </p>
          </div>

          <span className="rca-section-count">
            {hypotheses.length} potential lead
            {hypotheses.length === 1 ? "" : "s"}
          </span>
        </div>

        {hasPotentialLeads ? (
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
          <div className="rca-knowledge-empty">
            <span>⌕</span>
            <strong>No evidence-backed hypotheses generated</strong>
            <p>
              The available Jira and relevant knowledge evidence
              is not sufficient to suggest a potential cause.
            </p>
          </div>
        )}
      </section>

      {/* CONCLUSION */}
      <div className="rca-conclusion">
        <div className="rca-conclusion-heading">
          <div>
            <span className="rca-report-eyebrow">
              INVESTIGATION RESULT
            </span>
            <h4>Investigation Conclusion</h4>
          </div>

          <span className="hypothesis-status">
            Root Cause Undetermined
          </span>
        </div>

        <p>
          {report.conclusion?.message ||
            "Further investigation and validation are required."}
        </p>

        <div className="rca-conclusion-note">
          <strong>
            {hasPotentialLeads
              ? "Potential leads identified"
              : "More evidence required"}
          </strong>

          <span>
            {hasPotentialLeads
              ? "These are investigation leads, not confirmed root causes."
              : "Do not infer a root cause without supporting evidence."}
          </span>
        </div>
      </div>

      {report.generatedAt && (
        <p className="rca-timestamp">
          Generated: {new Date(report.generatedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}

export default RCAReport;
