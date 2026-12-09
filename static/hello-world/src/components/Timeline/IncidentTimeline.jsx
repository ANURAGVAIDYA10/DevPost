
import React, { useEffect, useMemo, useState } from "react";
import TimelineEvent from "./TimelineEvent";

const INITIAL_VISIBLE_EVENTS = 5;

function IncidentTimeline({
  timeline,
  loading,
  error,
  onRefresh,
}) {
  const [showAllEvents, setShowAllEvents] = useState(false);

  useEffect(() => {
    setShowAllEvents(false);
  }, [timeline?.generatedAt]);

  const events = useMemo(() => {
    if (!timeline?.events) return [];

    // Keep the latest events while preserving their original order.
    return timeline.events.slice(-INITIAL_VISIBLE_EVENTS);
  }, [timeline?.events]);

  const visibleEvents = showAllEvents
    ? timeline?.events || []
    : events;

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
        <button
          type="button"
          className="timeline-refresh-button"
          onClick={onRefresh}
        >
          ↻ Try Again
        </button>
      </div>
    );
  }

  if (!timeline) return null;

  const totalEvents = timeline.events?.length || 0;
  const hasMoreEvents = totalEvents > INITIAL_VISIBLE_EVENTS;

  return (
    <section className="incident-timeline">
      <div className="timeline-heading">
        <div>
          <div className="timeline-title-row">
            <h3>Incident Timeline</h3>
            <span className="timeline-event-count">
              {totalEvents}
            </span>
          </div>

          <p>Track the complete history of this incident</p>
        </div>

        <button
          type="button"
          className="timeline-refresh-button"
          onClick={onRefresh}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {timeline.warnings?.length > 0 && (
        <div className="timeline-warning">
          <strong>
            Some linked issue activity could not be retrieved.
          </strong>

          {timeline.warnings.map((warning, index) => (
            <p key={`${warning.issueKey}-${index}`}>
              {warning.issueKey}: {warning.message}
            </p>
          ))}
        </div>
      )}

      {totalEvents > 0 ? (
        <>
          <div className="timeline-list">
            {visibleEvents.map((event) => (
              <TimelineEvent
                key={event.id}
                event={event}
              />
            ))}
          </div>

          {hasMoreEvents && (
            <button
              type="button"
              className="timeline-expand-button"
              onClick={() =>
                setShowAllEvents((previous) => !previous)
              }
            >
              {showAllEvents ? (
                <>
                  Show less
                  <i className="fa-solid fa-chevron-up" />
                </>
              ) : (
                <>
                  View all {totalEvents} events
                  <i className="fa-solid fa-chevron-down" />
                </>
              )}
            </button>
          )}
        </>
      ) : (
        <div className="timeline-empty">
          <span>📭</span>
          <p>No timeline events found.</p>
        </div>
      )}

      <p className="timeline-generated">
        Last updated:{" "}
        {timeline.generatedAt
          ? new Date(timeline.generatedAt).toLocaleString()
          : "Unavailable"}
      </p>
    </section>
  );
}

export default IncidentTimeline;
