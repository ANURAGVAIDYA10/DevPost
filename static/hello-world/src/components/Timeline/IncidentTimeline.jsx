import React from "react";
import TimelineEvent from "./TimelineEvent";

function IncidentTimeline({
  timeline,
  loading,
  error,
  onRefresh,
}) {
  if (loading) {
    return (
      <div className="timeline-loading">
        <span>⏳</span>
        <p>Reconstructing incident timeline...</p>
        <p>Collecting Jira history and comments.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="investigation-error">
        <strong>Timeline unavailable</strong>
        <p>{error}</p>
      </div>
    );
  }

  if (!timeline) {
    return null;
  }

  return (
    <div className="incident-timeline">

      <div className="timeline-heading">

        <div>
          <h3>Incident Timeline</h3>

          <p>
            {timeline.totalEvents} events discovered
          </p>
        </div>

        <button
          className="timeline-refresh-button"
          onClick={onRefresh}
        >
          ↻ Refresh
        </button>

      </div>

      {timeline.warnings?.length > 0 && (
        <div className="timeline-warning">
          <strong>Some linked issue activity could not be retrieved.</strong>

          {timeline.warnings.map((warning, index) => (
            <p key={index}>
              {warning.issueKey}: {warning.message}
            </p>
          ))}
        </div>
      )}

      {timeline.events.length > 0 ? (

        <div className="timeline-list">

          {timeline.events.map((event) => (
            <TimelineEvent
              key={event.id}
              event={event}
            />
          ))}

        </div>

      ) : (

        <div className="timeline-empty">
          <span>📭</span>
          <p>No timeline events found.</p>
        </div>

      )}

      <p className="timeline-generated">
        Generated:{" "}
        {new Date(timeline.generatedAt).toLocaleString()}
      </p>

    </div>
  );
}

export default IncidentTimeline;