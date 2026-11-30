
  import api, { route } from "@forge/api";

  export async function getIssueCount(jql) {
    const response = await api.asUser().requestJira(
      route`/rest/api/3/search/approximate-count`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ jql }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Count API failed: ${response.status} - ${errorText}`
      );
    }

    const data = await response.json();
    return data.count ?? 0;
  }

  export async function getRecentIssues(projectKey) {
    const jql = `project = "${projectKey}" AND created >= -90d ORDER BY created DESC`;

    const response = await api.asUser().requestJira(
      route`/rest/api/3/search/jql`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jql,
          maxResults: 10,
          fields: [
            "summary",
            "status",
            "priority",
            "assignee",
            "issuetype",
            "created",
          ],
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Issue search failed: ${response.status} - ${errorText}`
      );
    }

    const data = await response.json();

    return (data.issues ?? []).map((issue) => ({
      id: issue.id,
      key: issue.key,
      summary: issue.fields.summary,
      issueType: issue.fields.issuetype?.name ?? "Unknown",
      status: issue.fields.status?.name ?? "Unknown",
      statusCategory:
        issue.fields.status?.statusCategory?.key ?? "unknown",
      priority: issue.fields.priority?.name ?? "Unassigned",
      assignee: issue.fields.assignee?.displayName ?? "Unassigned",
      created: issue.fields.created,
    }));
  }

  export async function getLinkedIssues(issueKey) {
    const response = await api.asUser().requestJira(
      route`/rest/api/3/issue/${issueKey}?fields=issuelinks`,
      {
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Linked issue search failed: ${response.status} - ${errorText}`
      );
    }

    const data = await response.json();

    return data.fields?.issuelinks ?? [];
  }

  export async function getIncidentByKey(issueKey) {
    const response = await api.asUser().requestJira(
      route`/rest/api/3/issue/${issueKey}?fields=summary,description,status,priority,issuetype,created,updated,issuelinks`,
      {
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Jira API failed: ${response.status} - ${errorText}`
      );
    }

    return response.json();
  }
  // ==========================================
  // GET ISSUE CHANGELOG
  // ==========================================

  export async function getIssueChangelog(issueKey) {
    const allChanges = [];

    const pageSize = 100;
    const maxPages = 5;

    for (let page = 0; page < maxPages; page++) {
      const startAt = page * pageSize;

      const response = await api.asUser().requestJira(
        route`/rest/api/3/issue/${issueKey}/changelog?startAt=${startAt}&maxResults=${pageSize}`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
          `Changelog API failed: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();

      const changes = data.values ?? [];

      allChanges.push(...changes);

      if (
        data.isLast === true ||
        changes.length === 0 ||
        allChanges.length >= (data.total ?? 0)
      ) {
        break;
      }
    }

    return allChanges;
  }


  // ==========================================
  // GET ISSUE COMMENTS
  // ==========================================

  export async function getIssueComments(issueKey) {
    const allComments = [];

    const pageSize = 100;
    const maxPages = 5;

    for (let page = 0; page < maxPages; page++) {
      const startAt = page * pageSize;

      const response = await api.asUser().requestJira(
        route`/rest/api/3/issue/${issueKey}/comment?startAt=${startAt}&maxResults=${pageSize}`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
          `Comments API failed: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();

      const comments = data.comments ?? [];

      allComments.push(...comments);

      if (
        data.startAt + comments.length >= (data.total ?? 0) ||
        comments.length === 0
      ) {
        break;
      }
    }

    return allComments;
  }

  // SEARCH HISTORICAL INCIDENT CANDIDATES
  export async function searchSimilarIncidentCandidates(projectKey, issueKey, limit = 50) {
    const jql = `project = "${projectKey}" AND key != "${issueKey}" ORDER BY created DESC`;

    const response = await api.asUser().requestJira(
      route`/rest/api/3/search/jql`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jql,
          maxResults: limit,
          fields: [
            "summary",
            "description",
            "status",
            "priority",
            "issuetype",
            "created",
            "updated",
            "resolution",
            "resolutiondate",
          ],
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Similar incident search failed: ${response.status} - ${errorText}`
      );
    }

    const data = await response.json();

    return (data.issues || []).map((issue) => ({
      key: issue.key,
      summary: issue.fields?.summary || "",
      description: issue.fields?.description || null,
      status: issue.fields?.status?.name || "Unknown",
      priority: issue.fields?.priority?.name || "Unknown",
      issueType: issue.fields?.issuetype?.name || "Unknown",
      created: issue.fields?.created || null,
      updated: issue.fields?.updated || null,
      resolution: issue.fields?.resolution?.name || null,
      resolutionDate: issue.fields?.resolutiondate || null,
    }));
  }

// ==========================================
// GET COMPLETE INCIDENT DETAILS FOR TRIAGE
// ==========================================

export async function getIncidentForTriage(issueKey) {
  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,project,issuetype,status,priority,assignee,reporter,labels,components,created,updated,environment`,
    {
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Incident triage retrieval failed: ${response.status} - ${errorText}`
    );
  }

  const data = await response.json();
  const fields = data.fields || {};

  return {
    id: data.id,
    key: data.key,

    summary: fields.summary || "",
    description: fields.description || null,

    project: {
      id: fields.project?.id || null,
      key: fields.project?.key || null,
      name: fields.project?.name || null,
    },

    issueType: fields.issuetype?.name || "Unknown",
    status: fields.status?.name || "Unknown",
    priority: fields.priority?.name || "Unassigned",

    assignee: {
      accountId: fields.assignee?.accountId || null,
      displayName: fields.assignee?.displayName || "Unassigned",
    },

    reporter: {
      accountId: fields.reporter?.accountId || null,
      displayName: fields.reporter?.displayName || "Unknown",
    },

    labels: fields.labels || [],

    components: (fields.components || []).map((component) => ({
      id: component.id,
      name: component.name,
    })),

    environment: fields.environment || null,

    created: fields.created || null,
    updated: fields.updated || null,
  };
}

export async function applyApprovedIncidentPriority(issueKey, approvedPriority) {
  const allowedPriorities = ["Highest", "High", "Medium", "Low", "Lowest"];

  if (!issueKey || !approvedPriority) {
    throw new Error("Issue key and approved priority are required.");
  }

  if (!allowedPriorities.includes(approvedPriority)) {
    throw new Error("Invalid priority selected.");
  }

  // Retrieve available Jira priorities and their IDs
  const prioritiesResponse = await api.asUser().requestJira(
    route`/rest/api/3/priority`,
    {
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!prioritiesResponse.ok) {
    throw new Error(
      `Unable to retrieve Jira priorities: ${prioritiesResponse.status}`
    );
  }

  const priorities = await prioritiesResponse.json();

  const matchingPriority = priorities.find(
    (priority) => priority.name === approvedPriority
  );

  if (!matchingPriority) {
    throw new Error(
      `Priority "${approvedPriority}" is not available in this Jira instance.`
    );
  }

  // Apply the explicitly approved priority
  const updateResponse = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}`,
    {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fields: {
          priority: {
            id: matchingPriority.id,
          },
        },
      }),
    }
  );

  if (!updateResponse.ok) {
    const errorText = await updateResponse.text();

    throw new Error(
      `Unable to update Jira priority: ${updateResponse.status} - ${errorText}`
    );
  }

  return {
    success: true,
    issueKey,
    updatedPriority: matchingPriority.name,
    message: `Priority for ${issueKey} updated to ${matchingPriority.name}.`,
  };
}
