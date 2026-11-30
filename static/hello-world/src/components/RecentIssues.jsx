import React from "react";

function RecentIssues({
  issues,
  loading,
  investigating,
  rcaLoading,
  onInvestigate,
}) {
  return (
    <div className="panel">

      <h3>Recent Issues</h3>

      {issues.length > 0 ? (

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
              {issues.map((issue) => (
                <tr key={issue.id}>

                  <td>{issue.key}</td>

                  <td>{issue.summary}</td>

                  <td>{issue.priority}</td>

                  <td>{issue.status}</td>

                  <td>{issue.assignee}</td>

                  <td>
                    <button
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

      ) : (

        !loading && (
          <p>No issues found in this project.</p>
        )

      )}

    </div>
  );
}

export default RecentIssues;