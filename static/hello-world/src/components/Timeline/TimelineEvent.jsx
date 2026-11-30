import React from "react";

function TimelineEvent({ event }) {
  const eventIcons = {
    ISSUE_CREATED: "🆕",
    FIELD_CHANGED: "🔄",
    COMMENT_ADDED: "💬",
  };

  return (
    <div className="timeline-event">

      <div className="timeline-marker">
        {eventIcons[event.eventType] || "📌"}
      </div>

      <div className="timeline-event-content">

        <div className="timeline-event-header">

          <strong>{event.title}</strong>

          <span className="timeline-issue-key">
            {event.issueKey}
          </span>

        </div>

        {event.description && (
          <p>{event.description}</p>
        )}

        <div className="timeline-event-meta">

          <span>
            👤 {event.author}
          </span>

          <span>
            {new Date(event.timestamp).toLocaleString()}
          </span>

        </div>

        <div className="timeline-event-footer">

          <span>{event.source}</span>

          {event.isLinkedIssue && (
            <span className="timeline-linked-badge">
              Linked issue
            </span>
          )}

        </div>

      </div>

    </div>
  );
}

export default TimelineEvent;