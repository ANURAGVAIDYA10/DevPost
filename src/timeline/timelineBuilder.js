// ==========================================
// BUILD INCIDENT TIMELINE
// ==========================================

export function buildIncidentTimeline(collection) {
  const events = (collection.events || [])
    .filter((event) => {
      return (
        event.timestamp &&
        !Number.isNaN(Date.parse(event.timestamp))
      );
    })
    .map((event, index) => ({
      id: `${event.issueKey}-${event.eventType}-${index}`,
      issueKey: event.issueKey,
      eventType: event.eventType,
      title: event.title,
      description: event.description || "",
      field: event.field || null,
      author: event.author || "Unknown",
      timestamp: event.timestamp,
      source: event.source,
      isLinkedIssue: Boolean(event.isLinkedIssue),
    }))
    .sort((a, b) => {
      return (
        new Date(a.timestamp).getTime() -
        new Date(b.timestamp).getTime()
      );
    });

  return {
    success: true,
    issueKey: collection.issueKey,
    totalEvents: events.length,
    linkedIssueCount: collection.linkedIssueCount,
    warnings: collection.warnings || [],
    events,
    generatedAt: new Date().toISOString(),
  };
}