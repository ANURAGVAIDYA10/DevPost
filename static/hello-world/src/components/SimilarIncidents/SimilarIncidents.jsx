
import React, { useEffect, useState } from "react";
import SimilarIncidentCard from "./SimilarIncidentCard";

const INITIAL_VISIBLE_MATCHES = 3;

function SimilarIncidents({
  data,
  loading,
  error,
  onRefresh,
}) {
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    setShowAll(false);
  }, [data]);

  const matches = data?.matches || [];
  const totalMatches = matches.length;

  const visibleMatches = showAll
    ? matches
    : matches.slice(0, INITIAL_VISIBLE_MATCHES);

  const hasMoreMatches =
    totalMatches > INITIAL_VISIBLE_MATCHES;

  return (
    <section className="similar-incidents-section">
      <div className="similar-incidents-header">
        <div>
          <div className="similar-title-row">
            <h3>Similar Incident Intelligence</h3>

            {!loading && data && (
              <span className="similar-match-count">
                {data.totalMatches ?? totalMatches} matches
              </span>
            )}
          </div>

          <p>Historical Jira incidents matching this incident</p>
        </div>

        <button
          type="button"
          className="similar-refresh-button"
          onClick={onRefresh}
          disabled={loading}
        >
          {loading ? (
            <>
              <i className="fa-solid fa-spinner fa-spin" />
              Searching...
            </>
          ) : (
            <>
              <i className="fa-solid fa-rotate" />
              Refresh
            </>
          )}
        </button>
      </div>

      {loading && (
        <div className="similar-state">
          <i className="fa-solid fa-spinner fa-spin" />
          <p>Searching historical incidents...</p>
        </div>
      )}

      {!loading && error && (
        <div className="similar-error">
          <strong>Unable to load similar incidents</strong>
          <p>{error}</p>
          <button
            type="button"
            className="similar-refresh-button"
            onClick={onRefresh}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div className="similar-summary">
            <div className="similar-summary-card">
              <span className="similar-summary-icon">
                <i className="fa-solid fa-magnifying-glass" />
              </span>
              <div>
                <strong>{data.totalCandidatesChecked}</strong>
                <span>Incidents checked</span>
              </div>
            </div>

            <div className="similar-summary-card">
              <span className="similar-summary-icon">
                <i className="fa-solid fa-clone" />
              </span>
              <div>
                <strong>{data.totalMatches}</strong>
                <span>Similar incidents found</span>
              </div>
            </div>
          </div>

          {totalMatches > 0 ? (
            <>
              <div className="similar-incidents-list">
                {visibleMatches.map((incident) => (
                  <SimilarIncidentCard
                    key={incident.key}
                    incident={incident}
                  />
                ))}
              </div>

              {hasMoreMatches && (
                <button
                  type="button"
                  className="similar-expand-button"
                  onClick={() =>
                    setShowAll((previous) => !previous)
                  }
                >
                  {showAll ? (
                    <>
                      Show less
                      <i className="fa-solid fa-chevron-up" />
                    </>
                  ) : (
                    <>
                      View all {totalMatches} similar incidents
                      <i className="fa-solid fa-chevron-down" />
                    </>
                  )}
                </button>
              )}
            </>
          ) : (
            <div className="similar-state">
              No similar historical incidents were found.
            </div>
          )}
        </>
      )}

      {!loading && !error && !data && (
        <div className="similar-state">
          Select an incident to view similar historical incidents.
        </div>
      )}
    </section>
  );
}

export default SimilarIncidents;
