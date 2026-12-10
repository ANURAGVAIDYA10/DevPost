
import React, { useEffect, useMemo, useState } from "react";

const PAGE_SIZE = 5;

function getPriorityClass(priority) {
  const value = String(priority || "").toLowerCase().trim();

  const priorityMap = {
    highest: "priority-highest",
    blocker: "priority-highest",
    critical: "priority-highest",
    high: "priority-high",
    major: "priority-high",
    medium: "priority-medium",
    moderate: "priority-medium",
    low: "priority-low",
    minor: "priority-low",
    lowest: "priority-lowest",
  };

  return priorityMap[value] || "priority-default";
}

function getStatusClass(status) {
  const value = String(status || "").toLowerCase().trim();

  if (
    ["done", "closed", "resolved", "complete", "completed"].includes(value)
  ) {
    return "status-done";
  }

  if (
    ["in progress", "in review", "under review", "active"].includes(value)
  ) {
    return "status-in-progress";
  }

  if (
    ["to do", "open", "new", "reopened"].includes(value)
  ) {
    return "status-todo";
  }

  if (
    ["backlog", "selected for development", "pending"].includes(value)
  ) {
    return "status-backlog";
  }

  if (["blocked", "on hold"].includes(value)) {
    return "status-blocked";
  }

  return "status-default";
}

function RecentIssues({
  issues = [],
  loading,
  investigating,
  rcaLoading,
  onInvestigate,
}) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalIssues = issues.length;
  const totalPages = Math.ceil(totalIssues / PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [issues]);

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const currentIssues = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;

    return issues.slice(startIndex, startIndex + PAGE_SIZE);
  }, [issues, currentPage]);

  const startItem =
    totalIssues === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;

  const endItem = Math.min(currentPage * PAGE_SIZE, totalIssues);

  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="panel recent-issues-panel">

      {/* HEADER */}

      <div className="recent-issues-header">
        <div>
          <h3>Recent Issues</h3>

          <p>
            {loading
              ? "Loading issues..."
              : `Showing ${startItem}-${endItem} of ${totalIssues} issues`}
          </p>
        </div>

        {!loading && totalIssues > 0 && (
          <span className="recent-issues-count">
            {totalIssues} Issues
          </span>
        )}
      </div>

      {/* TABLE */}

      {totalIssues > 0 ? (
        <>
          <div className="table-wrapper">
            <table className="recent-issues-table">
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Summary</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {currentIssues.map((issue) => (
                  <tr key={issue.id || issue.key}>
                    <td className="issue-key-cell">
                      {issue.key}
                    </td>

                    <td className="issue-summary-cell">
                      {issue.summary}
                    </td>

                    {/* PRIORITY BADGE */}

                    <td>
                      <span
                        className={`issue-priority-badge ${getPriorityClass(
                          issue.priority
                        )}`}
                      >
                        <span className="badge-dot" />
                        {issue.priority || "Unspecified"}
                      </span>
                    </td>

                    {/* STATUS BADGE */}

                    <td>
                      <span
                        className={`issue-status-badge ${getStatusClass(
                          issue.status
                        )}`}
                      >
                        <span className="badge-dot" />
                        {issue.status || "Unknown"}
                      </span>
                    </td>

                    <td className="issue-assignee-cell">
                      {issue.assignee || "Unassigned"}
                    </td>

                    {/* ACTION */}

                    <td>
                      <button
                        type="button"
                        className="investigate-button"
                        onClick={() => onInvestigate(issue)}
                        disabled={investigating || rcaLoading}
                      >
                        {investigating
                          ? "Investigating..."
                          : "Investigate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}

          {totalPages > 1 && (
            <div className="recent-issues-pagination">

              <div className="pagination-info">
                Page {currentPage} of {totalPages}
              </div>

              <div className="pagination-controls">

                <button
                  type="button"
                  className="pagination-arrow"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <i className="fa-solid fa-chevron-left" />
                  Previous
                </button>

                <div className="pagination-pages">
                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1
                  ).map((page) => (
                    <button
                      type="button"
                      key={page}
                      className={`pagination-page ${
                        currentPage === page ? "active" : ""
                      }`}
                      onClick={() => goToPage(page)}
                      aria-current={
                        currentPage === page ? "page" : undefined
                      }
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="pagination-arrow"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                  <i className="fa-solid fa-chevron-right" />
                </button>

              </div>
            </div>
          )}
        </>
      ) : (
        !loading && (
          <div className="recent-issues-empty">
            <i className="fa-regular fa-folder-open" />
            <p>No issues found in this project.</p>
          </div>
        )
      )}

      {loading && totalIssues === 0 && (
        <div className="recent-issues-empty">
          <span className="loading-indicator" />
          <p>Loading recent issues...</p>
        </div>
      )}

    </div>
  );
}

export default RecentIssues;
