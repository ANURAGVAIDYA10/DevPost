
import React from "react";
import SimilarIncidentCard from "./SimilarIncidentCard";

function SimilarIncidents({ data, loading, error, onRefresh }) {
  return (
    <section className="similar-incidents-section">
      <div className="similar-incidents-header">
        <div>
          <h3>Similar Incident Intelligence</h3>
          <p>Historical Jira incidents matching this incident</p>
        </div>

        <button
          className="similar-refresh-button"
          onClick={onRefresh}
          disabled={loading}
        >
          {loading ? "Searching..." : "Refresh"}
        </button>
      </div>

      {loading && (
        <div className="similar-state">
          Searching historical incidents...
        </div>
      )}

      {!loading && error && (
        <div className="similar-error">{error}</div>
      )}

      {!loading && !error && data && (
        <>
          <div className="similar-summary">
            <div>
              <strong>{data.totalCandidatesChecked}</strong>
              <span>Incidents checked</span>
            </div>

            <div>
              <strong>{data.totalMatches}</strong>
              <span>Similar incidents found</span>
            </div>
          </div>

          {data.matches?.length > 0 ? (
            <div className="similar-incidents-list">
              {data.matches.map((incident) => (
                <SimilarIncidentCard
                  key={incident.key}
                  incident={incident}
                />
              ))}
            </div>
          ) : (
            <div className="similar-state">
              No similar historical incidents were found.
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default SimilarIncidents;
