import {
  getIncidentByKey,
  getLinkedIssues,
  getIssueChangelog,
  getIssueComments,
} from "../services/jiraService";

import { extractDescription } from "../utils/jiraHelpers";

// ==========================================
// EXTRACT LINKED ISSUE KEYS
// ==========================================

function getLinkedIssueKeys(issueLinks = []) {
  const keys = new Set();

  for (const link of issueLinks) {
    if (link.inwardIssue?.key) {
      keys.add(link.inwardIssue.key);
    }

    if (link.outwardIssue?.key) {
      keys.add(link.outwardIssue.key);
    }
  }

  return [...keys];
}

// ==========================================
// COLLECT EVENTS FOR ONE ISSUE
// ==========================================

async function collectIssueEvents(issueKey, isLinkedIssue = false) {
  const [issueResult, changelog, comments] = await Promise.all([
    getIncidentByKey(issueKey),
    getIssueChangelog(issueKey),
    getIssueComments(issueKey),
  ]);

  const fields = issueResult.fields || {};
  const events = [];

  // Issue creation event
  if (fields.created) {
    events.push({
      issueKey,
      eventType: "ISSUE_CREATED",
      title: "Issue created",
      description: fields.summary || "",
      author: "Unknown",
      timestamp: fields.created,
      source: "Jira",
      isLinkedIssue,
    });
  }

  // Changelog events
  for (const history of changelog) {
    for (const item of history.items || []) {
      events.push({
        issueKey,
        eventType: "FIELD_CHANGED",
        title: `${item.field || "Field"} changed`,
        description: [
          item.fromString
            ? `From: ${item.fromString}`
            : null,
          item.toString
            ? `To: ${item.toString}`
            : null,
        ]
          .filter(Boolean)
          .join(" → "),
        field: item.field || "Unknown",
        author: history.author?.displayName || "Unknown",
        timestamp: history.created,
        source: "Jira Changelog",
        isLinkedIssue,
      });
    }
  }

  // Comment events
  for (const comment of comments) {
    events.push({
      issueKey,
      eventType: "COMMENT_ADDED",
      title: "Comment added",
      description: extractDescription(comment.body) || "",
      author: comment.author?.displayName || "Unknown",
      timestamp: comment.created,
      source: "Jira Comment",
      isLinkedIssue,
    });
  }

  return events;
}

// ==========================================
// COLLECT INCIDENT AND LINKED ISSUE EVENTS
// ==========================================

export async function collectIncidentTimeline(issueKey) {
  // Collect the primary incident's events.
  const incidentEvents = await collectIssueEvents(issueKey);

  // Find linked engineering issues.
  const linkedIssues = await getLinkedIssues(issueKey);

  const linkedIssueKeys = getLinkedIssueKeys(linkedIssues)
    .filter((key) => key !== issueKey)
    .slice(0, 10);

  const warnings = [];

  // Collect linked issue activity.
  const linkedResults = await Promise.allSettled(
    linkedIssueKeys.map((key) =>
      collectIssueEvents(key, true)
    )
  );

  const linkedEvents = [];

  linkedResults.forEach((result, index) => {
    if (result.status === "fulfilled") {
      linkedEvents.push(...result.value);
    } else {
      warnings.push({
        issueKey: linkedIssueKeys[index],
        message:
          result.reason?.message ||
          "Unable to retrieve linked issue activity.",
      });
    }
  });

  return {
    issueKey,
    events: [
      ...incidentEvents,
      ...linkedEvents,
    ],
    linkedIssueCount: linkedIssueKeys.length,
    warnings,
  };
}