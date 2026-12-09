
import React, { useEffect, useMemo, useState } from "react";

const PAGE_SIZE = 5;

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

  // Reset pagination when the issue list changes.
  useEffect(() => {
    setCurrentPage(1);
  }, [issues]);

  // Keep the current page valid if issues are removed.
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

  const endItem = Math.min(
    currentPage * PAGE_SIZE,
    totalIssues
  );

  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="panel recent-issues-panel">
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

      {totalIssues > 0 ? (
        <>
          <div className="table-wrapper">
            <table>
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
                    <td>{issue.key}</td>

                    <td>{issue.summary}</td>

                    <td>{issue.priority}</td>

                    <td>{issue.status}</td>

                    <td>{issue.assignee}</td>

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

          {/* Pagination */}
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
    </div>
  );
}

export default RecentIssues;
