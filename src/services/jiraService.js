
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
          maxResults: 50,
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
      route`/rest/api/3/issue/${issueKey}?fields=summary,description,status,priority,issuetype,created,updated,issuelinks,project,labels,components`,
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
// ==========================================
// GET ALL PROJECTS ACCESSIBLE TO THE USER
// ==========================================

export async function getAccessibleProjects() {
  const projects = [];
  const pageSize = 50;
  const maxPages = 20;

  for (let page = 0; page < maxPages; page++) {
    const startAt = page * pageSize;

    const response = await api.asUser().requestJira(
      route`/rest/api/3/project/search?startAt=${startAt}&maxResults=${pageSize}&orderBy=name`,
      {
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Unable to retrieve Jira projects: ${response.status} - ${errorText}`
      );
    }

    const data = await response.json();
    const values = data.values || [];

    projects.push(
      ...values
        .filter((project) => project.key)
        .map((project) => ({
          id: project.id,
          key: project.key,
          name: project.name || project.key,
          projectTypeKey: project.projectTypeKey || "unknown",
        }))
    );

    if (data.isLast === true || values.length === 0) {
      break;
    }
  }

  return projects;
}


// ==========================================
// GET RECENT ISSUES ACROSS ALL PROJECTS
// ==========================================

export async function getRecentIssuesForProjects(projectKeys) {
  if (!Array.isArray(projectKeys) || projectKeys.length === 0) {
    return [];
  }

  const safeKeys = projectKeys.filter((key) =>
    /^[A-Z][A-Z0-9_]*$/.test(key)
  );

  if (safeKeys.length === 0) {
    return [];
  }

  const projectList = safeKeys.map((key) => `"${key}"`).join(", ");

  const jql = `project in (${projectList}) AND created >= -90d ORDER BY created DESC`;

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
        maxResults: 50,
        fields: [
          "summary",
          "status",
          "priority",
          "assignee",
          "issuetype",
          "created",
          "project",
        ],
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Recent issue search failed: ${response.status} - ${errorText}`
    );
  }

  const data = await response.json();

  return (data.issues || []).map((issue) => ({
    id: issue.id,
    key: issue.key,
    summary: issue.fields.summary,
    issueType: issue.fields.issuetype?.name || "Unknown",
    status: issue.fields.status?.name || "Unknown",
    statusCategory:
      issue.fields.status?.statusCategory?.key || "unknown",
    priority: issue.fields.priority?.name || "Unassigned",
    assignee: issue.fields.assignee?.displayName || "Unassigned",
    created: issue.fields.created,
    project: {
      key: issue.fields.project?.key || issue.key.split("-")[0],
      name: issue.fields.project?.name || "Unknown",
    },
  }));
}

// ==========================================
// INCIDENT ANALYTICS - ALL ACCESSIBLE PROJECTS
// ==========================================


// ==========================================
// INCIDENT ANALYTICS - ALL ACCESSIBLE PROJECTS
// ==========================================


export async function getIncidentAnalytics(projects) {
  const safeProjects = (projects || []).filter(
    (project) =>
      project?.key &&
      /^[A-Z][A-Z0-9_]*$/.test(project.key)
  );

  if (!safeProjects.length) {
    return {
      success: true,
      totalLast30Days: 0,
      retrievedRecords: 0,
      isSampled: false,
      trends: [],
      priorities: [],
      statuses: [],
      projects: [],
      components: [],
      issues: [],
      resolution: {
        averageHours: null,
        resolvedCount: 0,
      },
    };
  }

  const projectKeys = safeProjects.map((project) => project.key);
  const projectList = projectKeys.map((key) => `"${key}"`).join(", ");

  const jql = `project in (${projectList}) AND created >= -30d ORDER BY created DESC`;

  const totalLast30Days = await getIssueCount(jql);

  const fields = [
    "summary",
    "project",
    "priority",
    "status",
    "assignee",
    "created",
    "resolutiondate",
    "components",
    "issuetype",
  ];

  const allIssues = [];
  let nextPageToken = null;

  const pageSize = 100;
  const maxPages = 10;

  for (let page = 0; page < maxPages; page++) {
    const body = {
      jql,
      maxResults: pageSize,
      fields,
    };

    if (nextPageToken) {
      body.nextPageToken = nextPageToken;
    }

    const response = await api.asUser().requestJira(
      route`/rest/api/3/search/jql`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Incident analytics search failed: ${response.status} - ${errorText}`
      );
    }

    const data = await response.json();
    const issues = data.issues || [];

    allIssues.push(...issues);

    nextPageToken = data.nextPageToken || null;

    if (!nextPageToken || issues.length === 0) {
      break;
    }
  }

  const priorityCounts = {};
  const statusCounts = {};
  const projectCounts = {};
  const componentCounts = {};
  const dailyCounts = {};

  for (let day = 29; day >= 0; day--) {
    const date = new Date();

    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - day);

    const key = date.toISOString().slice(0, 10);
    dailyCounts[key] = 0;
  }

  let totalResolutionHours = 0;
  let resolvedCount = 0;

  // Map raw Jira issues into frontend-friendly records.
  const formattedIssues = allIssues.map((issue) => {
    const issueFields = issue.fields || {};

    const priority = issueFields.priority?.name || "Unassigned";
    const status = issueFields.status?.name || "Unknown";

    const projectKey =
      issueFields.project?.key || issue.key.split("-")[0];

    const createdDate = issueFields.created
      ? new Date(issueFields.created)
      : null;

    const resolutionDate = issueFields.resolutiondate
      ? new Date(issueFields.resolutiondate)
      : null;

    const validCreatedDate =
      createdDate && !Number.isNaN(createdDate.getTime());

    const createdDateKey = validCreatedDate
      ? createdDate.toISOString().slice(0, 10)
      : null;

    // Priority distribution
    priorityCounts[priority] =
      (priorityCounts[priority] || 0) + 1;

    // Status distribution
    statusCounts[status] =
      (statusCounts[status] || 0) + 1;

    // Project distribution
    projectCounts[projectKey] =
      (projectCounts[projectKey] || 0) + 1;

    // Daily activity
    if (createdDateKey && dailyCounts[createdDateKey] !== undefined) {
      dailyCounts[createdDateKey]++;
    }

    // Component distribution
    for (const component of issueFields.components || []) {
      const name = component.name || "Unspecified";

      componentCounts[name] =
        (componentCounts[name] || 0) + 1;
    }

    // Resolution duration
    if (
      validCreatedDate &&
      resolutionDate &&
      !Number.isNaN(resolutionDate.getTime()) &&
      resolutionDate >= createdDate
    ) {
      totalResolutionHours +=
        (resolutionDate.getTime() - createdDate.getTime()) /
        (1000 * 60 * 60);

      resolvedCount++;
    }

    return {
      id: issue.id,
      key: issue.key,
      summary: issueFields.summary || "No summary",
      projectKey,
      projectName: issueFields.project?.name || projectKey,
      priority,
      status,
      assignee:
        issueFields.assignee?.displayName || "Unassigned",
      issueType: issueFields.issuetype?.name || "Unknown",
      created: issueFields.created || null,
      createdDate: createdDateKey,
      resolutionDate: issueFields.resolutiondate || null,
    };
  });

  const projectNameByKey = new Map(
    safeProjects.map((project) => [project.key, project.name])
  );

  return {
    success: true,
    period: "Last 30 days",

    totalLast30Days,
    retrievedRecords: allIssues.length,
    isSampled: allIssues.length < totalLast30Days,
    retrievalLimit: pageSize * maxPages,

    trends: Object.entries(dailyCounts).map(([date, count]) => ({
      date,
      count,
    })),

    priorities: Object.entries(priorityCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),

    statuses: Object.entries(statusCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),

    projects: Object.entries(projectCounts)
      .map(([key, count]) => ({
        key,
        name: projectNameByKey.get(key) || key,
        count,
      }))
      .sort((a, b) => b.count - a.count),

    components: Object.entries(componentCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),

    // Individual Jira records for interactive filtering.
    issues: formattedIssues,

    resolution: {
      averageHours: resolvedCount
        ? Math.round(totalResolutionHours / resolvedCount)
        : null,
      resolvedCount,
    },

    generatedAt: new Date().toISOString(),
  };
}
