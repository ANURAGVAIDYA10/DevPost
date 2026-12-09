
import api, { route } from "@forge/api";

// ==========================================
// CONFIGURATION
// ==========================================

// IncidentIQ demo projects.
// The source issue's project is also included automatically.
const RELATED_PROJECT_KEYS = ["FI", "FP"];

const ISSUE_FIELDS = [
  "summary",
  "description",
  "project",
  "issuetype",
  "status",
  "priority",
  "assignee",
  "reporter",
  "labels",
  "components",
  "created",
  "updated",
  "resolution",
  "issuelinks",
];

// ==========================================
// HELPERS
// ==========================================

function extractText(value) {
  if (!value) return "";

  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value
      .map(extractText)
      .filter(Boolean)
      .join(" ");
  }

  if (typeof value === "object") {
    if (value.type === "text") {
      return value.text || "";
    }

    if (Array.isArray(value.content)) {
      return value.content
        .map(extractText)
        .filter(Boolean)
        .join(" ");
    }

    return "";
  }

  return "";
}

// ==========================================
// MAP JIRA ISSUE
// ==========================================

function mapIssue(issue) {
  const fields = issue.fields || {};

  return {
    id: issue.id,
    key: issue.key,

    summary: fields.summary || "",
    description: extractText(fields.description),

    issueType: fields.issuetype?.name || "Unknown",
    status: fields.status?.name || "Unknown",
    priority: fields.priority?.name || "Unassigned",

    project: {
      key: fields.project?.key || null,
      name: fields.project?.name || null,
    },

    components: (fields.components || []).map((item) => ({
      id: item.id,
      name: item.name,
    })),

    labels: fields.labels || [],

    assignee: fields.assignee?.displayName || "Unassigned",
    reporter: fields.reporter?.displayName || "Unknown",

    created: fields.created || null,
    updated: fields.updated || null,
    resolution: fields.resolution?.name || null,
  };
}

// ==========================================
// FETCH SINGLE JIRA ISSUE
// ==========================================

async function fetchIssue(issueKey) {
const response = await api.asUser().requestJira(
  route`/rest/api/3/issue/${issueKey}?fields=${ISSUE_FIELDS.join(",")}`,
  {
    headers: {
      Accept: "application/json",
    },
  }
);

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Unable to retrieve ${issueKey}: ${response.status} - ${errorText}`
    );
  }

  const issue = await response.json();

  return issue;
}

// ==========================================
// FETCH CROSS-PROJECT ISSUES
// ==========================================

async function fetchCrossProjectIssues(projectKeys, sourceIssueKey) {
  const validProjectKeys = [...new Set(projectKeys)]
    .filter((key) => /^[A-Z][A-Z0-9_]*$/.test(key));

  if (!validProjectKeys.length) {
    return [];
  }

  const projectList = validProjectKeys
    .map((key) => `"${key}"`)
    .join(", ");

  const jql =
    `project in (${projectList}) AND key != "${sourceIssueKey}" ORDER BY updated DESC`;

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
        maxResults: 100,
        fields: ISSUE_FIELDS.filter(
          (field) => field !== "assignee" &&
            field !== "reporter" &&
            field !== "issuelinks"
        ),
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Cross-project Jira search failed: ${response.status} - ${errorText}`
    );
  }

  const data = await response.json();

  return (data.issues || []).map(mapIssue);
}

// ==========================================
// EXTRACT LINKED ISSUE REFERENCES
// ==========================================

function getLinkedIssueReferences(issue) {
  const links = issue.fields?.issuelinks || [];

  return links.map((link) => {
    const linkedIssue = link.inwardIssue || link.outwardIssue;

    if (!linkedIssue) {
      return null;
    }

    return {
      key: linkedIssue.key,
      linkType: link.type?.name || "Related",
      direction: link.inwardIssue ? "INWARD" : "OUTWARD",
    };
  }).filter(Boolean);
}

// ==========================================
// FETCH FULL LINKED ISSUE DETAILS
// ==========================================

async function fetchLinkedIssues(references) {
  const results = await Promise.all(
    references.map(async (reference) => {
      try {
        const issue = await fetchIssue(reference.key);

        return {
          ...mapIssue(issue),
          linkType: reference.linkType,
          direction: reference.direction,
          retrievalStatus: "FULL",
        };
      } catch (error) {
        // Keep the relationship visible even if full issue
        // details cannot be retrieved by the current user.
        console.warn(
          `Unable to retrieve linked issue ${reference.key}:`,
          error.message
        );

        return {
          key: reference.key,
          summary: "",
          issueType: "Unknown",
          status: "Unknown",
          priority: "Unassigned",
          project: {
            key: reference.key.split("-")[0] || null,
            name: null,
          },
          components: [],
          labels: [],
          description: "",
          linkType: reference.linkType,
          direction: reference.direction,
          retrievalStatus: "REFERENCE_ONLY",
        };
      }
    })
  );

  return results;
}

// ==========================================
// MAIN CHANGE IMPACT COLLECTOR
// ==========================================

export async function collectChangeImpactEvidence(issueKey) {
  if (!issueKey || typeof issueKey !== "string") {
    throw new Error("A valid Jira issue key is required.");
  }

  const normalizedKey = issueKey.trim().toUpperCase();

  if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(normalizedKey)) {
    throw new Error("Invalid Jira issue key format.");
  }

  // 1. Retrieve source issue
  const sourceIssue = await fetchIssue(normalizedKey);

  const source = mapIssue(sourceIssue);

  if (!source.project.key) {
    throw new Error("Unable to identify the source issue project.");
  }

  // 2. Identify linked issue references
  const linkedReferences = getLinkedIssueReferences(sourceIssue);

  // 3. Retrieve full linked issue details
  const linkedIssues = await fetchLinkedIssues(linkedReferences);

  // 4. Include source project and configured related projects
  const projectKeys = [
    source.project.key,
    ...RELATED_PROJECT_KEYS,
  ];

  // 5. Retrieve issues across projects
  const projectIssues = await fetchCrossProjectIssues(
    projectKeys,
    normalizedKey
  );

  // 6. Remove duplicate candidates
const candidateMap = new Map();

// Add project-search results first.
for (const issue of projectIssues) {
  if (issue.key !== normalizedKey) {
    candidateMap.set(issue.key, issue);
  }
}

// Merge linked issue records afterwards.
for (const issue of linkedIssues) {
  if (issue.key !== normalizedKey) {
    const existing = candidateMap.get(issue.key) || {};

    candidateMap.set(issue.key, {
      ...existing,
      ...issue,
      components: issue.components?.length
        ? issue.components
        : existing.components || [],
      labels: issue.labels?.length
        ? issue.labels
        : existing.labels || [],
      description: issue.description || existing.description || "",
    });
  }
}

const allCandidates = [...candidateMap.values()];

  // 7. Calculate evidence counts
  const projectCounts = {};

  for (const issue of allCandidates) {
    const projectKey = issue.project?.key || "UNKNOWN";

    projectCounts[projectKey] =
      (projectCounts[projectKey] || 0) + 1;
  }

  return {
    success: true,

    sourceIssue: source,

    linkedIssues,

    projectIssues: allCandidates,

    evidenceSummary: {
      linkedIssueCount: linkedIssues.length,
      projectIssueCount: projectIssues.length,
      uniqueCandidateCount: allCandidates.length,
      componentCount: source.components.length,
      labelCount: source.labels.length,
      projectsAnalyzed: [...new Set(projectKeys)],
      projectCounts,
    },

    collectedAt: new Date().toISOString(),
  };
}
