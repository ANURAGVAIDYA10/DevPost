
import api, { route } from "@forge/api";

const PAGE_SIZE = 100;
const MAX_PAGES = 5;

/**
 * Get the currently authenticated Jira user.
 */
export async function getCurrentJiraUser() {
  const response = await api.asUser().requestJira(
    route`/rest/api/3/myself`,
    {
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Unable to retrieve current Jira user: ${response.status}`
    );
  }

  const user = await response.json();

  return {
    accountId: user.accountId,
    displayName: user.displayName,
    emailAddress: user.emailAddress || null,
  };
}

/**
 * Fetch unresolved Jira issues assigned to the current user.
 */
export async function getMyOpenIssues() {
  const jql =
    "assignee = currentUser() AND resolution IS EMPTY ORDER BY priority DESC, updated DESC";

  const issues = [];
  let nextPageToken;

  for (let page = 0; page < MAX_PAGES; page++) {
    const requestBody = {
      jql,
      maxResults: PAGE_SIZE,
      fields: [
        "summary",
        "project",
        "issuetype",
        "status",
        "priority",
        "assignee",
        "created",
        "updated",
        "duedate",
      ],
    };

    if (nextPageToken) {
      requestBody.nextPageToken = nextPageToken;
    }

    const response = await api.asUser().requestJira(
      route`/rest/api/3/search/jql`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Unable to fetch assigned issues: ${response.status} - ${errorText}`
      );
    }

    const data = await response.json();

    issues.push(...(data.issues || []));

    nextPageToken = data.nextPageToken;

    if (!nextPageToken) {
      break;
    }
  }

  return issues.map((issue) => ({
    id: issue.id,
    key: issue.key,
    summary: issue.fields.summary,
    project: {
      id: issue.fields.project?.id || null,
      key: issue.fields.project?.key || null,
      name: issue.fields.project?.name || null,
    },
    issueType: issue.fields.issuetype?.name || "Unknown",
    status: issue.fields.status?.name || "Unknown",
    priority: issue.fields.priority?.name || "Unassigned",
    assignee: {
      accountId: issue.fields.assignee?.accountId || null,
      displayName: issue.fields.assignee?.displayName || "Unassigned",
    },
    created: issue.fields.created || null,
    updated: issue.fields.updated || null,
    dueDate: issue.fields.duedate || null,
  }));
}

/**
 * Retrieve current user and their Jira workload.
 */
export async function getMyDelegationWorkload() {
  const [user, issues] = await Promise.all([
    getCurrentJiraUser(),
    getMyOpenIssues(),
  ]);

  return {
    user,
    issues,
    totalIssues: issues.length,
    hasMore: issues.length === PAGE_SIZE * MAX_PAGES,
  };
}
