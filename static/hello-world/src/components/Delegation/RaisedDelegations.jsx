
import React, { useEffect, useMemo, useState } from "react";
import {
  getRaisedDelegations,
  updateDelegationRequest,
  deleteDelegationRequest,
} from "../../delegation-services/delegationService";

function formatDate(value) {
  if (!value) return "Not specified";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusLabel(status) {
  const normalized = String(status || "").toUpperCase();

  if (normalized === "PENDING") return "Pending";
  if (normalized === "APPROVED") return "Approved";
  if (normalized === "REJECTED") return "Rejected";

  return normalized || "Unknown";
}

function RaisedDelegations() {
  const [delegations, setDelegations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [activeFilter, setActiveFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedRequest, setExpandedRequest] = useState(null);

  const [actionMenu, setActionMenu] = useState(null);
  const [editingRequest, setEditingRequest] = useState(null);

  const [editForm, setEditForm] = useState({
    startDate: "",
    endDate: "",
    projectKeys: "",
    reason: "",
    instructions: "",
  });

  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingRequest, setDeletingRequest] = useState(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    loadDelegations();
  }, []);

  async function loadDelegations(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await getRaisedDelegations();
      setDelegations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load delegation requests.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const summary = useMemo(
    () => ({
      total: delegations.length,
      pending: delegations.filter(
        (item) => String(item.status).toUpperCase() === "PENDING"
      ).length,
      approved: delegations.filter(
        (item) => String(item.status).toUpperCase() === "APPROVED"
      ).length,
      rejected: delegations.filter(
        (item) => String(item.status).toUpperCase() === "REJECTED"
      ).length,
    }),
    [delegations]
  );

  const filteredDelegations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return delegations.filter((item) => {
      const status = String(item.status || "").toUpperCase();

      const matchesFilter =
        activeFilter === "ALL" || status === activeFilter;

      const searchableText = [
        item.requestId,
        item.delegateeDisplayName,
        item.delegateeEmail,
        item.reason,
        ...(Array.isArray(item.projectKeys) ? item.projectKeys : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesFilter && (!query || searchableText.includes(query));
    });
  }, [delegations, activeFilter, searchQuery]);

  function handleFilterChange(filter) {
    setActiveFilter(filter);
    setExpandedRequest(null);
    setActionMenu(null);
  }

  function toggleDetails(requestId) {
    setExpandedRequest((current) =>
      current === requestId ? null : requestId
    );
  }

  function openEditModal(item) {
    setEditingRequest(item);

    setEditForm({
      startDate: item.startDate || "",
      endDate: item.endDate || "",
      projectKeys: Array.isArray(item.projectKeys)
        ? item.projectKeys.join(", ")
        : "",
      reason: item.reason || "",
      instructions: item.instructions || "",
    });

    setActionMenu(null);
    setActionError("");
  }

  async function handleSaveEdit(event) {
    event.preventDefault();

    if (!editingRequest) return;

    try {
      setSavingEdit(true);
      setActionError("");

      const updates = {
        startDate: editForm.startDate,
        endDate: editForm.endDate,
        projectKeys: editForm.projectKeys
          .split(",")
          .map((key) => key.trim().toUpperCase())
          .filter(Boolean),
        reason: editForm.reason.trim(),
        instructions: editForm.instructions.trim(),
      };

      await updateDelegationRequest(
        editingRequest.requestId,
        updates
      );

      setEditingRequest(null);
      await loadDelegations(true);
    } catch (err) {
      setActionError(err.message || "Unable to update request.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteRequest(item) {
    const confirmed = window.confirm(
      `Delete delegation request ${item.requestId}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingRequest(item.requestId);
      setActionError("");

      await deleteDelegationRequest(item.requestId);

      setActionMenu(null);
      setExpandedRequest(null);

      await loadDelegations(true);
    } catch (err) {
      setActionError(err.message || "Unable to delete request.");
    } finally {
      setDeletingRequest(null);
    }
  }

  if (loading) {
    return (
      <section className="raised-delegations">
        <div className="raised-loading">
          <span className="raised-loader" />
          <strong>Loading your delegations</strong>
          <p>Retrieving your delegation requests...</p>
        </div>
      </section>
    );
  }

  if (error && delegations.length === 0) {
    return (
      <section className="raised-delegations">
        <div className="raised-error">
          <span className="raised-message-icon">!</span>
          <h3>Unable to load your requests</h3>
          <p>{error}</p>
          <button
            className="raised-action-btn"
            onClick={() => loadDelegations()}
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  const filters = [
    { key: "ALL", label: "All requests", count: summary.total },
    { key: "PENDING", label: "Pending", count: summary.pending },
    { key: "APPROVED", label: "Approved", count: summary.approved },
    { key: "REJECTED", label: "Rejected", count: summary.rejected },
  ];

  return (
    <section className="raised-delegations">
      {/* Activity ledger header */}
      <div className="raised-ledger-header">
        <div className="raised-ledger-title">
          <span className="raised-ledger-kicker">WORKSPACE / DELEGATION LOG</span>
          <h2>My Raised Delegations</h2>
          <p>A complete record of the handovers you've initiated.</p>
        </div>

        <div className="raised-ledger-header-actions">
          <span className="raised-ledger-count">
            <strong>{summary.total}</strong>
            <span>{summary.total === 1 ? "request" : "requests"} recorded</span>
          </span>
          <button
            className="raised-refresh-btn"
            onClick={() => loadDelegations(true)}
            disabled={refreshing}
            title="Refresh delegation requests"
          >
            <span className={refreshing ? "raised-refresh-icon spinning" : "raised-refresh-icon"}>
              ↻
            </span>
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {error && (
        <div className="raised-inline-error">{error}</div>
      )}

      {/* Single status distribution panel */}
      <div className="raised-status-overview">
        <div className="raised-status-overview-top">
          <div>
            <span className="raised-ledger-kicker">REQUEST BREAKDOWN</span>
            <h3>Request status</h3>
          </div>
          <button
            type="button"
            className={`raised-status-total ${activeFilter === "ALL" ? "active" : ""}`}
            onClick={() => handleFilterChange("ALL")}
          >
            <strong>{summary.total}</strong>
            <span>All requests</span>
          </button>
        </div>

        <div className="raised-status-track" role="presentation">
          <span className="raised-status-segment pending" style={{ width: `${summary.total ? (summary.pending / summary.total) * 100 : 0}%` }} />
          <span className="raised-status-segment approved" style={{ width: `${summary.total ? (summary.approved / summary.total) * 100 : 0}%` }} />
          <span className="raised-status-segment rejected" style={{ width: `${summary.total ? (summary.rejected / summary.total) * 100 : 0}%` }} />
          <span className="raised-status-segment empty" style={{ width: `${summary.total ? 0 : 100}%` }} />
        </div>

        <div className="raised-status-legend">
          <button
            type="button"
            className={`raised-status-legend-item pending ${activeFilter === "PENDING" ? "active" : ""}`}
            onClick={() => handleFilterChange("PENDING")}
          >
            <span className="raised-legend-dot" />
            <span>Pending</span>
            <strong>{summary.pending}</strong>
          </button>
          <button
            type="button"
            className={`raised-status-legend-item approved ${activeFilter === "APPROVED" ? "active" : ""}`}
            onClick={() => handleFilterChange("APPROVED")}
          >
            <span className="raised-legend-dot" />
            <span>Approved</span>
            <strong>{summary.approved}</strong>
          </button>
          <button
            type="button"
            className={`raised-status-legend-item rejected ${activeFilter === "REJECTED" ? "active" : ""}`}
            onClick={() => handleFilterChange("REJECTED")}
          >
            <span className="raised-legend-dot" />
            <span>Rejected</span>
            <strong>{summary.rejected}</strong>
          </button>
        </div>
      </div>

      {/* Request discovery */}
      <div className="raised-discovery-heading">
        <div>
          <span className="raised-section-kicker">ACTIVITY REGISTER</span>
          <h3>Delegation records</h3>
          <p>Find a request, review its details or manage its status.</p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="raised-toolbar">
        <div className="raised-search">
          <span>⌕</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by request ID, delegatee or project..."
            aria-label="Search delegation requests"
          />

          {searchQuery && (
            <button
              type="button"
              className="raised-clear-search"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="raised-filter-list" aria-label="Filter requests">
          {filters.map((filter) => (
            <button
              type="button"
              key={filter.key}
              className={`raised-filter-btn ${
                activeFilter === filter.key ? "active" : ""
              }`}
              onClick={() => handleFilterChange(filter.key)}
            >
              {filter.label}
              <span>{filter.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Request list heading */}
      <div className="raised-list-heading">
        <div>
          <h3>Delegation requests</h3>
          <p>
            Showing {filteredDelegations.length} of {delegations.length} requests
          </p>
        </div>
      </div>

      {/* Request list */}
      {filteredDelegations.length === 0 ? (
        <div className="raised-empty">
          <span className="raised-empty-icon">
            {delegations.length === 0 ? "↗" : "⌕"}
          </span>

          <h3>
            {delegations.length === 0
              ? "No delegation requests yet"
              : "No matching requests"}
          </h3>

          <p>
            {delegations.length === 0
              ? "Requests you create will appear here. Start by creating your first delegation."
              : "Try changing the status filter or search with a different keyword."}
          </p>

          {(searchQuery || activeFilter !== "ALL") && (
            <button
              className="raised-action-btn"
              onClick={() => {
                setSearchQuery("");
                setActiveFilter("ALL");
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="raised-request-list">
          {filteredDelegations.map((item) => {
            const isExpanded = expandedRequest === item.requestId;
            const isMenuOpen = actionMenu === item.requestId;
            const status = String(item.status || "").toLowerCase();
            const normalizedStatus = String(item.status || "").toUpperCase();

            return (
              <article
                className={`raised-request-card status-${status} ${
                  isExpanded ? "expanded" : ""
                } ${isMenuOpen ? "menu-open" : ""}`}
                key={item.requestId}
              >
                <div className="raised-request-main">
                  <div className="raised-request-identity">
                    <div className="raised-avatar">
                      {(item.delegateeDisplayName || "U")
                        .trim()
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="raised-person-info">
                      <strong>
                        {item.delegateeDisplayName || "Unknown delegatee"}
                      </strong>
                      <span>Delegatee</span>
                    </div>
                  </div>

                  <div className="raised-request-meta">
                    <span className="raised-meta-label">REQUEST ID</span>
                    <strong title={item.requestId}>
                      {item.requestId || "-"}
                    </strong>
                  </div>

                  <div className="raised-request-meta">
                    <span className="raised-meta-label">DURATION</span>
                    <strong>
                      {formatDate(item.startDate)} – {formatDate(item.endDate)}
                    </strong>
                  </div>

                  <div className="raised-request-meta">
                    <span className="raised-meta-label">PROJECTS</span>
                    <div className="raised-project-tags">
                      {Array.isArray(item.projectKeys) &&
                      item.projectKeys.length > 0 ? (
                        item.projectKeys.map((project) => (
                          <span key={project}>{project}</span>
                        ))
                      ) : (
                        <span>-</span>
                      )}
                    </div>
                  </div>

                  {/* All request actions stay together in this container */}
                  <div className="raised-request-actions">
                    <span className={`raised-status ${status}`}>
                      <span className="raised-status-dot" />
                      {getStatusLabel(item.status)}
                    </span>

                    <div className="raised-action-controls">
                      <button
                        type="button"
                        className="raised-details-btn"
                        onClick={() => toggleDetails(item.requestId)}
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? "Hide details" : "View details"}
                        <span>{isExpanded ? "⌃" : "⌄"}</span>
                      </button>

                      {["PENDING", "APPROVED"].includes(normalizedStatus) && (
                        <div className="raised-action-menu-wrapper">
                          <button
                            type="button"
                            className="raised-menu-trigger"
                            onClick={() =>
                              setActionMenu((current) =>
                                current === item.requestId
                                  ? null
                                  : item.requestId
                              )
                            }
                            aria-label="Request actions"
                            aria-expanded={isMenuOpen}
                          >
                            ⋮
                          </button>

                          {isMenuOpen && (
                            <div className="raised-action-dropdown">
                              {normalizedStatus === "PENDING" && (
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                >
                                  <span>✎</span>
                                  Edit request
                                </button>
                              )}

                              <button
                                type="button"
                                className="delete-action"
                                disabled={
                                  deletingRequest === item.requestId
                                }
                                onClick={() => handleDeleteRequest(item)}
                              >
                                <span>⌫</span>
                                {deletingRequest === item.requestId
                                  ? "Deleting..."
                                  : "Delete request"}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded request details */}
                {isExpanded && (
                  <div className="raised-request-details">
                    <div className="raised-details-grid">
                      <div>
                        <span>Request ID</span>
                        <strong>{item.requestId || "-"}</strong>
                      </div>

                      <div>
                        <span>Delegatee</span>
                        <strong>
                          {item.delegateeDisplayName || "Unknown"}
                        </strong>
                      </div>

                      <div>
                        <span>Start date</span>
                        <strong>{formatDate(item.startDate)}</strong>
                      </div>

                      <div>
                        <span>End date</span>
                        <strong>{formatDate(item.endDate)}</strong>
                      </div>

                      <div>
                        <span>Created on</span>
                        <strong>
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleString()
                            : "Not available"}
                        </strong>
                      </div>

                      <div>
                        <span>Last updated</span>
                        <strong>
                          {item.updatedAt
                            ? new Date(item.updatedAt).toLocaleString()
                            : "Not available"}
                        </strong>
                      </div>
                    </div>

                    <div className="raised-detail-block">
                      <span>Reason for delegation</span>
                      <p>{item.reason || "No reason provided."}</p>
                    </div>

                    <div className="raised-detail-block">
                      <span>Handover instructions</span>
                      <p>
                        {item.instructions ||
                          "No additional instructions provided."}
                      </p>
                    </div>

                    {item.decisionComment && (
                      <div className="raised-detail-block">
                        <span>Decision comment</span>
                        <p>{item.decisionComment}</p>
                      </div>
                    )}

                    {item.decisionAt && (
                      <div className="raised-detail-block">
                        <span>Decision date</span>
                        <p>
                          {new Date(item.decisionAt).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Edit modal */}
      {editingRequest && (
        <div
          className="raised-modal-overlay"
          onClick={() => {
            if (!savingEdit) setEditingRequest(null);
          }}
        >
          <div
            className="raised-edit-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="raised-modal-header">
              <div>
                <span className="raised-eyebrow">
                  REQUEST MANAGEMENT
                </span>
                <h2>Edit Delegation Request</h2>
                <p>Update the details of your pending request.</p>
              </div>

              <button
                type="button"
                className="raised-modal-close"
                disabled={savingEdit}
                onClick={() => setEditingRequest(null)}
              >
                ×
              </button>
            </div>

            <div className="raised-modal-request-info">
              <span>REQUEST ID</span>
              <strong>{editingRequest.requestId}</strong>
              <span className="raised-status pending">
                <span className="raised-status-dot" />
                Pending
              </span>
            </div>

            <form onSubmit={handleSaveEdit}>
              <div className="raised-edit-grid">
                <label>
                  Start date
                  <input
                    type="date"
                    required
                    value={editForm.startDate}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        startDate: event.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  End date
                  <input
                    type="date"
                    required
                    min={editForm.startDate}
                    value={editForm.endDate}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        endDate: event.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label className="raised-edit-field">
                Project keys
                <input
                  type="text"
                  required
                  placeholder="Example: FI, FP or ALL"
                  value={editForm.projectKeys}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      projectKeys: event.target.value,
                    })
                  }
                />
                <small>Separate multiple project keys with commas.</small>
              </label>

              <label className="raised-edit-field">
                Reason for delegation
                <textarea
                  required
                  rows={3}
                  value={editForm.reason}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      reason: event.target.value,
                    })
                  }
                />
              </label>

              <label className="raised-edit-field">
                Handover instructions
                <textarea
                  rows={4}
                  value={editForm.instructions}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      instructions: event.target.value,
                    })
                  }
                />
              </label>

              {actionError && (
                <div className="raised-inline-error">
                  {actionError}
                </div>
              )}

              <div className="raised-modal-actions">
                <button
                  type="button"
                  className="raised-modal-cancel"
                  disabled={savingEdit}
                  onClick={() => setEditingRequest(null)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="raised-modal-save"
                  disabled={savingEdit}
                >
                  {savingEdit ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default RaisedDelegations;
