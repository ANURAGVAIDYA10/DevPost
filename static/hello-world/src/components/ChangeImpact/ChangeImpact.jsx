
import React, { useState } from "react";
import { runChangeImpactAnalysis } from "../../services/changeImpactService";

// ==========================================
// RISK BADGE
// ==========================================

function RiskBadge({ risk }) {
  const styles = {
    HIGH: "impact-risk-high",
    MEDIUM: "impact-risk-medium",
    LOW: "impact-risk-low",
  };

  return (
    <span className={`impact-risk-badge ${styles[risk] || ""}`}>
      {risk || "UNKNOWN"} RISK
    </span>
  );
}

// ==========================================
// PROJECT CARD
// ==========================================

function ProjectCard({ projectKey, count }) {
  const projectDescriptions = {
    FI: "Service Management Incidents",
    FP: "Engineering Issues",
  };

  return (
    <div className="impact-project-card">
      <div className="impact-project-icon">
        {projectKey}
      </div>

      <div>
        <strong>{projectKey}</strong>
        <p>
          {projectDescriptions[projectKey] || "Jira Project"}
        </p>
      </div>

      <span className="impact-project-count">
        {count}
      </span>
    </div>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

function ChangeImpact() {
  const [issueKey, setIssueKey] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // RUN ANALYSIS
  // ==========================================

  const handleAnalyze = async (event) => {
    event.preventDefault();

    if (!issueKey.trim()) {
      setError("Enter a Jira issue key.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setReport(null);

      const response = await runChangeImpactAnalysis(issueKey);

      if (!response?.success || !response?.report) {
        throw new Error("The analysis returned an invalid response.");
      }

      setReport(response.report);

    } catch (err) {
      console.error("Change impact analysis failed:", err);
      setError(err.message || "Unable to analyze change impact.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // REPORT DATA
  // ==========================================

  const assessment = report?.assessment;
  const source = report?.sourceIssue;
  const affectedIssues = report?.affectedIssues || [];

  const projectCounts =
    report?.evidenceSummary?.projectCounts || {};

  const projectEntries = Object.entries(projectCounts);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="panel change-impact">

      {/* HEADER */}

      <div className="impact-header">
        <div>
          <h3>Change Impact Analysis</h3>
          <p>
            Identify potentially affected issues and assess change risk.
          </p>
        </div>

        <span className="impact-header-badge">
          IMPACT INTELLIGENCE
        </span>
      </div>

      {/* ISSUE INPUT */}

      <form className="impact-search" onSubmit={handleAnalyze}>
        <label htmlFor="impact-issue-key">
          Jira Issue Key
        </label>

        <div className="impact-search-controls">
          <input
            id="impact-issue-key"
            type="text"
            placeholder="Example: FP-1 or FI-1"
            value={issueKey}
            onChange={(event) => setIssueKey(event.target.value)}
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading || !issueKey.trim()}
          >
            {loading ? "Analyzing..." : "Analyze Impact"}
          </button>
        </div>

        <small>
          Supports Change Requests and other Jira issue types.
        </small>
      </form>

      {/* LOADING */}

      {loading && (
        <div className="impact-loading">
          Collecting Jira evidence across projects and analyzing related issues...
        </div>
      )}

      {/* ERROR */}

      {error && (
        <div className="impact-error">
          {error}
        </div>
      )}

      {/* RESULTS */}

      {report && (
        <div className="impact-results">

          {/* SOURCE ISSUE */}

          <section className="impact-source">
            <div>
              <span className="impact-label">
                ANALYZED ISSUE
              </span>

              <h4>
                {source?.key} · {source?.summary}
              </h4>

              <p>
                {source?.issueType} · {source?.status} · Priority: {source?.priority}
              </p>
            </div>

            <RiskBadge risk={assessment?.overallRisk} />
          </section>

          {/* RISK SUMMARY */}

          <section className="impact-summary">

            <div className="impact-stat">
              <span>Total Analyzed</span>
              <strong>{assessment?.totalAnalyzed ?? 0}</strong>
            </div>

            <div className="impact-stat high">
              <span>High Risk</span>
              <strong>{assessment?.highRiskCount ?? 0}</strong>
            </div>

            <div className="impact-stat medium">
              <span>Medium Risk</span>
              <strong>{assessment?.mediumRiskCount ?? 0}</strong>
            </div>

            <div className="impact-stat low">
              <span>Low Risk</span>
              <strong>{assessment?.lowRiskCount ?? 0}</strong>
            </div>

          </section>

          {/* CROSS-PROJECT IMPACT */}

          <section className="impact-projects">

            <div className="impact-section-heading">
              <h4>Cross-Project Impact</h4>

              <span>
                {projectEntries.length} projects analyzed
              </span>
            </div>

            {projectEntries.length > 0 ? (
              <div className="impact-project-grid">

                {projectEntries.map(([projectKey, count]) => (
                  <ProjectCard
                    key={projectKey}
                    projectKey={projectKey}
                    count={count}
                  />
                ))}

              </div>
            ) : (
              <p>
                No cross-project issues were retrieved.
              </p>
            )}

          </section>

          {/* POTENTIALLY AFFECTED COMPONENTS */}

          <section className="impact-components">
            <h4>Potentially Affected Components</h4>

            {assessment?.affectedComponents?.length > 0 ? (
              <div className="impact-tags">

                {assessment.affectedComponents.map((component) => (
                  <span key={component}>
                    {component}
                  </span>
                ))}

              </div>
            ) : (
              <p>No shared components identified.</p>
            )}
          </section>

          {/* AFFECTED ISSUES */}

          <section className="impact-issues">

            <div className="impact-section-heading">
              <h4>Potentially Affected Issues</h4>

              <span>
                {affectedIssues.length} issues
              </span>
            </div>

            {affectedIssues.length > 0 ? (
              <div className="impact-table-wrapper">

                <table className="impact-table">

                  <thead>
                    <tr>
                      <th>Issue</th>
                      <th>Project</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Score</th>
                      <th>Risk</th>
                    </tr>
                  </thead>

                  <tbody>

                    {affectedIssues.map((issue) => (
                      <tr key={issue.key}>

                        <td>
                          <strong>{issue.key}</strong>
                          <small>{issue.summary}</small>
                        </td>

                        <td>
                          <strong>
                            {issue.project?.key ||
                              issue.key?.split("-")[0] ||
                              "Unknown"}
                          </strong>
                        </td>

                        <td>{issue.issueType}</td>

                        <td>{issue.status}</td>

                        <td>{issue.score}/100</td>

                        <td>
                          <RiskBadge risk={issue.riskLevel} />
                        </td>

                      </tr>
                    ))}

                  </tbody>

                </table>

              </div>
            ) : (
              <p>
                No potentially affected issues were identified in the retrieved projects.
              </p>
            )}

          </section>

          {/* EVIDENCE AND REASONING */}

          <section className="impact-evidence">

            <h4>Evidence and Reasoning</h4>

            {affectedIssues.map((issue) => (

              <div
                className="impact-evidence-card"
                key={issue.key}
              >

                <div className="impact-evidence-heading">
                  <strong>
                    {issue.key} · {issue.summary}
                  </strong>

                  <RiskBadge risk={issue.riskLevel} />
                </div>

                <ul>
                  {(issue.reasons || []).map((reason, index) => (
                    <li key={index}>
                      {reason}
                    </li>
                  ))}
                </ul>

                {issue.evidence?.componentMatches?.length > 0 && (
                  <p>
                    Shared components:{" "}
                    {issue.evidence.componentMatches.join(", ")}
                  </p>
                )}

                {issue.evidence?.labelMatches?.length > 0 && (
                  <p>
                    Shared labels:{" "}
                    {issue.evidence.labelMatches.join(", ")}
                  </p>
                )}

                {issue.evidence?.keywordMatches?.length > 0 && (
                  <p>
                    Shared keywords:{" "}
                    {issue.evidence.keywordMatches.join(", ")}
                  </p>
                )}

              </div>

            ))}

          </section>

          {/* METHODOLOGY */}

          <section className="impact-methodology">

            <h4>Analysis Methodology</h4>

            <p>
              {report.methodology?.type ||
                "Deterministic evidence-based scoring"}
            </p>

            <p>
              Direct Jira link: +50 | Shared component: +25 |
              Shared label: +15 | Shared keyword: +3
            </p>

            <p>
              Projects analyzed:{" "}
              {(report.evidenceSummary?.projectsAnalyzed || []).join(", ") ||
                "Not available"}
            </p>

            <p>
              Analysis generated:{" "}
              {report.analyzedAt
                ? new Date(report.analyzedAt).toLocaleString()
                : "Unknown"}
            </p>

          </section>

          {/* WARNINGS */}

          <section className="impact-warnings">

            <h4>Assessment Limitations</h4>

            <ul>
              {(report.warnings || []).map((warning, index) => (
                <li key={index}>
                  {warning}
                </li>
              ))}
            </ul>

          </section>

        </div>
      )}

    </div>
  );
}

export default ChangeImpact;
