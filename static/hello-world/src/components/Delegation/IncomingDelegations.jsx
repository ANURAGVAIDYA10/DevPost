
import React, { useEffect, useState } from "react";
import {
  getIncomingDelegations,
  decideDelegation,
} from "../../delegation-services/delegationService";

function IncomingDelegations() {
  const [delegations, setDelegations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  // Load incoming delegation requests
  const loadRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getIncomingDelegations();
      setDelegations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load incoming requests.");
    } finally {
      setLoading(false);
    }
  };

  // Load requests when component opens
  useEffect(() => {
    loadRequests();
  }, []);

  // Approve or reject a delegation request
  const handleDecision = async (requestId, decision) => {
    const action = decision === "APPROVED" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this delegation request?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(requestId);
      setError("");

      await decideDelegation(requestId, decision);

      await loadRequests();
    } catch (err) {
      setError(err.message || "Unable to process the request.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <section className="incoming-delegations">
      <div className="incoming-header">
        <div>
          <h2>Incoming Delegation Requests</h2>
          <p>Requests assigned to you by other Jira users.</p>
        </div>

        <button onClick={loadRequests} disabled={loading}>
          Refresh
        </button>
      </div>

      {loading ? (
        <p>Loading incoming requests...</p>
      ) : error && delegations.length === 0 ? (
        <div className="incoming-error">
          <p>{error}</p>
          <button onClick={loadRequests}>Retry</button>
        </div>
      ) : delegations.length === 0 ? (
        <div className="incoming-empty">
          <h3>No incoming requests</h3>
          <p>Delegation requests assigned to you will appear here.</p>
          {error && <p className="incoming-error">{error}</p>}
        </div>
      ) : (
        <>
          {error && <p className="incoming-error">{error}</p>}

          <div className="incoming-table-wrapper">
            <table className="incoming-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Requested By</th>
                  <th>Duration</th>
                  <th>Projects</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {delegations.map((item) => (
                  <tr key={item.requestId}>
                    <td>{item.requestId}</td>

                    <td>{item.delegatorName || "Unknown"}</td>

                    <td>
                      {item.startDate} – {item.endDate}
                    </td>

                    <td>
                      {Array.isArray(item.projectKeys)
                        ? item.projectKeys.join(", ")
                        : "-"}
                    </td>

                    <td>{item.reason || "-"}</td>

                    <td>
                      <span
                        className={`incoming-status ${String(
                          item.status || ""
                        ).toLowerCase()}`}
                      >
                        {item.status || "Unknown"}
                      </span>
                    </td>

                    <td>
                      {item.status === "PENDING" ? (
                        <div className="incoming-actions">
                          <button
                            className="incoming-approve-btn"
                            disabled={processingId === item.requestId}
                            onClick={() =>
                              handleDecision(item.requestId, "APPROVED")
                            }
                          >
                            {processingId === item.requestId
                              ? "Processing..."
                              : "Approve"}
                          </button>

                          <button
                            className="incoming-reject-btn"
                            disabled={processingId === item.requestId}
                            onClick={() =>
                              handleDecision(item.requestId, "REJECTED")
                            }
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span>Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

export default IncomingDelegations;
