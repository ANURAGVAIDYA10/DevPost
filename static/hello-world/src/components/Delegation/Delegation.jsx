import { router } from "@forge/bridge";
import React, { useEffect, useState } from "react";
import EaziLogo from "../EaziLogo";

import {
  getMyDelegationWorkload,
  createDelegationRequest,
} from "../../delegation-services/delegationService";

import CreateDelegation from "./CreateDelegation";
import RaisedDelegations from "./RaisedDelegations";
import IncomingDelegations from "./IncomingDelegations";

function Delegation() {
  const [activeSection, setActiveSection] = useState("raised");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [workload, setWorkload] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
const pageSize = 5;

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdRequest, setCreatedRequest] = useState(null);

  useEffect(() => {
    loadWorkload();
  }, []);

  async function loadWorkload() {
    try {
      setLoading(true);
      setError("");
      setCurrentPage(1);

      const data = await getMyDelegationWorkload();
      setWorkload(data);
    } catch (err) {
      setError(err.message || "Unable to load your Jira workload.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateRequest(request) {
    try {
      setSaving(true);
      setSubmitError("");

      const savedRequest = await createDelegationRequest(request);

      setCreatedRequest(savedRequest);
      setShowCreateForm(false);
      setActiveSection("raised");
    } catch (err) {
      setSubmitError(
        err.message || "Unable to create delegation request."
      );
    } finally {
      setSaving(false);
    }
  }

 const issues = workload?.issues || [];

const totalPages = Math.ceil(issues.length / pageSize);

const startIndex = (currentPage - 1) * pageSize;

const paginatedIssues = issues.slice(
  startIndex,
  startIndex + pageSize
);

  const highPriority = issues.filter((issue) =>
    ["Highest", "High", "Critical", "Blocker"].includes(issue.priority)
  ).length;

  const projectCount = new Set(
    issues.map((issue) => issue.project?.key).filter(Boolean)
  ).size;

  const closeCreateForm = () => {
    setShowCreateForm(false);
    setSubmitError("");
  };

  return (
    <div className="delegation-page">

      {/* PAGE HEADER */}
      <header className="dc-header">
        <div className="dc-header-content">
          <EaziLogo className="eazi-page-logo" />

          <div>
            <span className="dc-eyebrow">
              EASY SOLUTION FOR YOU!
            </span>

            <h1>Delegation Center</h1>

            <p>
              Keep work moving, even when responsibilities change.
            </p>
          </div>
        </div>

        {!showCreateForm && !createdRequest && (
          <button
            className="dc-create-button"
            onClick={() => {
              setSubmitError("");
              setShowCreateForm(true);
            }}
          >
            <span>＋</span>
            Create Delegation
          </button>
        )}
      </header>

      
{/* DELEGATION COMMAND CENTER */}
{!showCreateForm && !createdRequest && (
  <section className="dc-command-center">

    {/* Welcome hero */}
    <div className="dc-command-hero">
      <div className="dc-hero-content">
        <span className="dc-hero-eyebrow">
          <span className="dc-live-dot" />
          YOUR DELEGATION COMMAND CENTER
        </span>

        <h2>
          Welcome back,
          <br />
          <span>{workload?.user?.displayName || "there"}</span>
        </h2>

        <p>
          Stay ahead of your workload, manage responsibilities
          and keep your team moving.
        </p>

        <div className="dc-hero-actions">
          <span className="dc-hero-status">
            <span className="dc-live-dot" />
            Jira workspace connected
          </span>

          <button
            className="dc-hero-refresh"
            onClick={loadWorkload}
            disabled={loading}
            title="Refresh workload"
          >
            <span>{loading ? "↻" : "⟳"}</span>
            Refresh data
          </button>
        </div>
      </div>

      <div className="dc-hero-visual">
        <div className="dc-hero-orbit dc-orbit-one" />
        <div className="dc-hero-orbit dc-orbit-two" />

        <div className="dc-hero-emblem">
          <span>↗</span>
        </div>

        <div className="dc-hero-floating dc-floating-top">
          <span>▤</span>
          <div>
            <strong>{loading ? "—" : issues.length}</strong>
            <small>Open issues</small>
          </div>
        </div>

        <div className="dc-hero-floating dc-floating-bottom">
          <span>✓</span>
          <div>
            <strong>{loading ? "—" : highPriority}</strong>
            <small>High priority</small>
          </div>
        </div>
      </div>
    </div>

    {/* Workload intelligence */}
    <div className="dc-intelligence-grid">

      <div className="dc-intelligence-card dc-workload-card">
        <div className="dc-intelligence-heading">
          <div>
            <span className="dc-section-label">WORKLOAD INTELLIGENCE</span>
            <h3>Your workload at a glance</h3>
            <p>A quick breakdown of your assigned Jira issues.</p>
          </div>
          <span className="dc-intelligence-icon">◈</span>
        </div>

        <div className="dc-workload-total">
          <strong>{loading ? "—" : issues.length}</strong>
          <span>Unresolved issues assigned to you</span>
        </div>

        <div className="dc-workload-breakdown">
          <div className="dc-breakdown-row">
            <div className="dc-breakdown-label">
              <span className="dc-breakdown-dot critical" />
              <span>High priority</span>
              <strong>{loading ? "—" : highPriority}</strong>
            </div>

            <div className="dc-breakdown-track">
              <div
                className="dc-breakdown-fill critical"
                style={{
                  width: issues.length
                    ? `${(highPriority / issues.length) * 100}%`
                    : "0%",
                }}
              />
            </div>
          </div>

          <div className="dc-breakdown-row">
            <div className="dc-breakdown-label">
              <span className="dc-breakdown-dot normal" />
              <span>Other priorities</span>
              <strong>
                {loading ? "—" : issues.length - highPriority}
              </strong>
            </div>

            <div className="dc-breakdown-track">
              <div
                className="dc-breakdown-fill normal"
                style={{
                  width: issues.length
                    ? `${((issues.length - highPriority) / issues.length) * 100}%`
                    : "0%",
                }}
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="dc-workload-error">
            {error}
            <button onClick={loadWorkload}>Retry</button>
          </div>
        )}
      </div>

      <div className="dc-intelligence-card dc-project-card">
        <div className="dc-intelligence-heading">
          <div>
            <span className="dc-section-label">PROJECT FOOTPRINT</span>
            <h3>Where your work lives</h3>
            <p>Projects with issues assigned to you.</p>
          </div>
          <span className="dc-intelligence-icon purple">▦</span>
        </div>

        <div className="dc-project-highlight">
          <strong>{loading ? "—" : projectCount}</strong>
          <span>Active projects in your workload</span>
        </div>

        <div className="dc-project-insight">
          <span className="dc-project-insight-icon">⌘</span>
          <div>
            <strong>Stay connected</strong>
            <p>
              Keep track of responsibilities across your Jira projects
              from one workspace.
            </p>
          </div>
        </div>
      </div>
    </div>

    {/* Quick workspace strip */}
    <div className="dc-command-footer">
      <div className="dc-footer-profile">
        <div className="dc-footer-avatar">
          {(workload?.user?.displayName || "U")
            .charAt(0)
            .toUpperCase()}
        </div>

        <div>
          <strong>
            {workload?.user?.displayName || "Current user"}
          </strong>
          <span>Jira account</span>
        </div>
      </div>

      <div className="dc-footer-divider" />

      <div className="dc-footer-stat">
        <span>OPEN WORKLOAD</span>
        <strong>{loading ? "—" : issues.length} issues</strong>
      </div>

      <div className="dc-footer-stat">
        <span>PROJECT COVERAGE</span>
        <strong>{loading ? "—" : projectCount} projects</strong>
      </div>

      <div className="dc-footer-stat">
        <span>NEEDS ATTENTION</span>
        <strong>{loading ? "—" : highPriority} high priority</strong>
      </div>
    </div>
  </section>
)}


      {/* DELEGATION NAVIGATION */}
      {!showCreateForm && !createdRequest && (
        <section className="dc-workspace">
          <div className="dc-workspace-heading">
            <div>
              <span className="dc-section-label">DELEGATION WORKSPACE</span>
              <h2>Manage your delegations</h2>
              <p>Choose which requests you want to manage.</p>
            </div>
          </div>

          <div className="dc-navigation">
            <button
              className={`dc-navigation-card ${
                activeSection === "raised" ? "active" : ""
              }`}
              onClick={() => setActiveSection("raised")}
            >
              <span className="dc-navigation-icon blue">↗</span>

              <span className="dc-navigation-copy">
                <strong>My Delegations</strong>
                <small>Requests you have created</small>
              </span>

              <span className="dc-navigation-arrow">→</span>
            </button>

            <button
              className={`dc-navigation-card ${
                activeSection === "incoming" ? "active" : ""
              }`}
              onClick={() => setActiveSection("incoming")}
            >
              <span className="dc-navigation-icon purple">↙</span>

              <span className="dc-navigation-copy">
                <strong>Incoming Requests</strong>
                <small>Requests assigned to you</small>
              </span>

              <span className="dc-navigation-arrow">→</span>
            </button>
          </div>

          <div className="dc-section-content">
            {activeSection === "raised" ? (
              <RaisedDelegations />
            ) : (
              <IncomingDelegations />
            )}
          </div>
        </section>
      )}

      {/* CREATE DELEGATION FORM */}
      {showCreateForm && (
        <section className="dc-form-section">
          <div className="dc-back-heading">
            <button
              className="dc-back-button"
              onClick={closeCreateForm}
              disabled={saving}
            >
              ← Back to Delegations
            </button>

            <span className="dc-section-label">NEW DELEGATION</span>
            <h2>Create a delegation request</h2>
            <p>
              Select a teammate and define the responsibilities to hand over.
            </p>
          </div>

          {submitError && (
            <div className="delegation-form-error">
              {submitError}
            </div>
          )}

          <CreateDelegation
            onCancel={closeCreateForm}
            onSubmit={handleCreateRequest}
            saving={saving}
          />
        </section>
      )}

      {/* SUCCESS CONFIRMATION */}
      {createdRequest && (
        <section className="dc-success-section">
          <div className="dc-success-icon">✓</div>

          <span className="dc-section-label">REQUEST SUBMITTED</span>

          <h2>Delegation request created!</h2>

          <p>
            Your request has been saved successfully.
          </p>

          <div className="dc-success-details">
            <div>
              <span>Request ID</span>
              <strong>{createdRequest.requestId}</strong>
            </div>

            <div>
              <span>Delegatee</span>
              <strong>{createdRequest.delegateeDisplayName}</strong>
            </div>

            <div>
              <span>Duration</span>
              <strong>
                {createdRequest.startDate} – {createdRequest.endDate}
              </strong>
            </div>

            <div>
              <span>Projects</span>
              <strong>
                {createdRequest.projectKeys?.join(", ")}
              </strong>
            </div>

            <div>
              <span>Status</span>
              <strong className="dc-success-status">
                {createdRequest.status}
              </strong>
            </div>
          </div>

          <button
            className="dc-create-button"
            onClick={() => {
              setCreatedRequest(null);
              setActiveSection("raised");
            }}
          >
            View My Delegations →
          </button>
        </section>
      )}

      {/* JIRA WORKLOAD DETAILS */}
      {!showCreateForm && !createdRequest && (
        <section className="dc-issues-section">
          <div className="dc-issues-heading">
            <div>
              <span className="dc-section-label">JIRA INTELLIGENCE</span>
              <h2>My Jira Workload</h2>
              <p>Unresolved Jira issues currently assigned to you.</p>
            </div>

            <span className="dc-issue-count">
              {loading ? "Loading..." : `${issues.length} Issues`}
            </span>
          </div>

          {loading ? (
            <div className="dc-issues-empty">
              Loading your Jira workload...
            </div>
          ) : error ? (
            <div className="dc-issues-empty">
              Unable to load workload.
            </div>
          ) : issues.length === 0 ? (
            <div className="dc-issues-empty">
              <span>✓</span>
              <strong>You're all caught up!</strong>
              <p>No unresolved Jira issues are currently assigned to you.</p>
            </div>
          ) : (
            <div className="table-wrapper dc-issues-table-wrapper">
              <table className="dc-issues-table">
                <thead>
                  <tr>
                    <th>Issue</th>
                    <th>Summary</th>
                    <th>Project</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Due date</th>
                  </tr>
                </thead>

                <tbody>
 {paginatedIssues.map((issue) => (
    <tr key={issue.id}>
      <td>
  <button
    type="button"
    className="dc-issue-link"
    onClick={() =>
      router.navigate({
        target: "issue",
        issueKey: issue.key,
      })
    }
  >
    {issue.key} ↗
  </button>
</td>

      <td className="dc-issue-summary">
        {issue.summary}
      </td>

      <td>
        <span className="dc-project-badge">
          {issue.project?.key || "-"}
        </span>
      </td>

      <td>
        <span className={`dc-priority-badge ${
          ["Highest", "High", "Critical", "Blocker"].includes(issue.priority)
            ? "priority-high"
            : issue.priority === "Medium"
            ? "priority-medium"
            : "priority-low"
        }`}>
          <span className="dc-badge-dot" />
          {issue.priority || "-"}
        </span>
      </td>

      <td>
        <span className={`dc-status-badge ${
          issue.status?.toLowerCase().replace(/\s+/g, "-")
        }`}>
          {issue.status || "-"}
        </span>
      </td>

      <td>
        <span className="dc-due-date">
          {issue.dueDate || "Not set"}
        </span>
      </td>
    </tr>
  ))}
</tbody>
              </table>
            </div>
            
          )}
          {issues.length > pageSize && (
  <div className="dc-pagination">
    <span className="dc-pagination-info">
      Showing {startIndex + 1}–
      {Math.min(startIndex + pageSize, issues.length)}
      {" "}of {issues.length} issues
    </span>

    <div className="dc-pagination-controls">
      <button
        type="button"
        className="dc-page-button"
        disabled={currentPage === 1}
        onClick={() =>
          setCurrentPage((page) => Math.max(1, page - 1))
        }
      >
        ← Previous
      </button>

      <span className="dc-page-indicator">
        Page {currentPage} of {totalPages}
      </span>

      <button
        type="button"
        className="dc-page-button"
        disabled={currentPage >= totalPages}
        onClick={() =>
          setCurrentPage((page) =>
            Math.min(totalPages, page + 1)
          )
        }
      >
        Next →
      </button>
    </div>
  </div>
)}

          {workload?.hasMore && (
            <p className="dc-pagination-note">
              Showing the first 500 issues. Additional issues may exist.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

export default Delegation;
