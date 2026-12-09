
import api, { route } from "@forge/api";
import { extractConfluenceText } from "../utils/confluenceHelpers";

const SPACE_KEY = "DKB";
const MAX_SEARCH_RESULTS = 20;
const MAX_PRIMARY_DOCUMENTS = 5;
const MAX_RELATED_DOCUMENTS = 5;
const MAX_CONTENT_LENGTH = 12000;

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "this", "that",
  "are", "was", "were", "has", "have", "had", "into",
  "after", "before", "when", "where", "what", "which",
  "will", "would", "could", "should", "can", "not",
  "but", "its", "our", "their", "there", "then",
  "been", "being", "all", "any", "some", "fails",
  "failure", "issue", "incident", "jira", "project",
  "please", "check", "show", "related", "possible",
  "current", "actual", "information", "details"
]);

// Technical synonyms are grouped into concepts.
// A match on a synonym counts as evidence for its concept.
const CONCEPT_GROUPS = {
  database: [
    "database", "databases", "db", "sql",
    "postgres", "postgresql", "mysql"
  ],
  connectivity: [
    "connectivity", "connection", "connections",
    "connect", "connected", "connectivity"
  ],
  pool: [
    "pool", "pooling", "exhaustion",
    "exhausted", "saturation"
  ],
  performance: [
    "performance", "latency", "slow",
    "slowness", "response", "throughput"
  ],
  payment: [
    "payment", "payments", "gateway",
    "transaction", "checkout", "billing"
  ],
  authentication: [
    "authentication", "authorization",
    "login", "token", "password", "identity"
  ],
  network: [
    "network", "dns", "firewall",
    "routing", "connectivity"
  ],
  deployment: [
    "deployment", "deploy", "release",
    "rollback", "regression"
  ],
  messaging: [
    "messaging", "message", "email",
    "notification", "notifications", "queue"
  ]
};

const TERM_TO_CONCEPT = new Map();

for (const [concept, terms] of Object.entries(CONCEPT_GROUPS)) {
  for (const term of terms) {
    TERM_TO_CONCEPT.set(term, concept);
  }
}

function tokenize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .map((word) => word.trim())
    .filter(
      (word) =>
        word.length > 2 &&
        !STOP_WORDS.has(word)
    );
}

function getSearchTerms(searchTerm) {
  return [...new Set(tokenize(searchTerm))].slice(0, 12);
}

function getConcepts(terms) {
  return [
    ...new Set(
      terms.map((term) =>
        TERM_TO_CONCEPT.get(term) || term
      )
    )
  ];
}

function getMatchedConcepts(documentTokens, searchTerms) {
  const documentTokenSet = new Set(documentTokens);

  const matchedTerms = searchTerms.filter((term) => {
    const concept = TERM_TO_CONCEPT.get(term);

    if (!concept) {
      return documentTokenSet.has(term);
    }

    const synonyms = CONCEPT_GROUPS[concept] || [];

    return synonyms.some((synonym) =>
      documentTokenSet.has(synonym)
    );
  });

  const matchedConcepts = [
    ...new Set(
      matchedTerms.map((term) =>
        TERM_TO_CONCEPT.get(term) || term
      )
    )
  ];

  return {
    matchedTerms,
    matchedConcepts
  };
}

function scoreDocument(title, content, searchTerms) {
  const titleTokens = tokenize(title);
  const contentTokens = tokenize(content);

  const titleMatches = getMatchedConcepts(
    titleTokens,
    searchTerms
  );

  const contentMatches = getMatchedConcepts(
    contentTokens,
    searchTerms
  );

  // A concept already matched in the title is not
  // counted again as a separate content concept.
  const allMatchedConcepts = [
    ...new Set([
      ...titleMatches.matchedConcepts,
      ...contentMatches.matchedConcepts
    ])
  ];

  const titleScore =
    titleMatches.matchedConcepts.length * 6;

  const contentOnlyConcepts =
    contentMatches.matchedConcepts.filter(
      (concept) =>
        !titleMatches.matchedConcepts.includes(concept)
    );

  const contentScore =
    contentOnlyConcepts.length * 2;

  const score = titleScore + contentScore;

  const isStrongMatch =
    (
      titleMatches.matchedConcepts.length >= 2
    ) ||
    (
      titleMatches.matchedConcepts.length >= 1 &&
      contentOnlyConcepts.length >= 1 &&
      allMatchedConcepts.length >= 2
    ) ||
    (
      titleMatches.matchedConcepts.length === 0 &&
      contentOnlyConcepts.length >= 4
    );

  const matchReason = [
    titleMatches.matchedTerms.length
      ? `Title matched: ${titleMatches.matchedTerms.join(", ")}`
      : null,

    contentOnlyConcepts.length
      ? `Content matched: ${contentOnlyConcepts.join(", ")}`
      : null
  ]
    .filter(Boolean)
    .join(" | ") || "No meaningful matching evidence.";

  return {
    score,
    titleMatches: titleMatches.matchedTerms,
    contentMatches: contentMatches.matchedTerms,
    matchedTerms: [
      ...new Set([
        ...titleMatches.matchedTerms,
        ...contentMatches.matchedTerms
      ])
    ],
    matchedConcepts: allMatchedConcepts,
    isStrongMatch,
    matchReason
  };
}

function escapeCqlValue(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

async function retrievePage(result, searchTerms) {
  const contentId = result.content?.id;

  if (!contentId) {
    return null;
  }

  try {
    const response = await api.asApp().requestConfluence(
      route`/wiki/api/v2/pages/${contentId}?body-format=storage`,
      {
        headers: {
          Accept: "application/json"
        }
      }
    );

    if (!response.ok) {
      console.warn(
        `Unable to retrieve Confluence page ${contentId}: ${response.status}`
      );
      return null;
    }

    const page = await response.json();

    const content = extractConfluenceText(
      page.body?.storage?.value || ""
    ).slice(0, MAX_CONTENT_LENGTH);

    const relevance = scoreDocument(
      page.title,
      content,
      searchTerms
    );

    return {
      id: page.id,
      title: page.title,
      spaceKey: SPACE_KEY,
      url: result.url || null,
      content,

      relevanceScore: relevance.score,
      matchedTerms: relevance.matchedTerms,
      matchedConcepts: relevance.matchedConcepts,
      titleMatches: relevance.titleMatches,
      contentMatches: relevance.contentMatches,
      matchReason: relevance.matchReason,
      isStrongMatch: relevance.isStrongMatch
    };
  } catch (error) {
    console.error(
      `Confluence page retrieval failed for ${contentId}:`,
      error.message
    );
    return null;
  }
}

export async function searchConfluencePages(searchTerm) {
  const searchTerms = getSearchTerms(searchTerm);

  if (!searchTerms.length) {
    return {
      success: true,
      searchTerm,
      searchTerms: [],
      documents: [],
      relatedDocuments: [],
      totalFound: 0,
      message: "No meaningful incident keywords were available."
    };
  }

  const keywordQuery = searchTerms
    .map((term) => `text ~ "${escapeCqlValue(term)}"`)
    .join(" OR ");

  const cql =
    `space = "${SPACE_KEY}" AND type = page AND (${keywordQuery})`;

  const searchResponse = await api.asApp().requestConfluence(
    route`/wiki/rest/api/search?cql=${cql}&limit=${MAX_SEARCH_RESULTS}`,
    {
      headers: {
        Accept: "application/json"
      }
    }
  );

  if (!searchResponse.ok) {
    const details = await searchResponse.text();

    throw new Error(
      `Confluence search failed: ${searchResponse.status} - ${details}`
    );
  }

  const searchData = await searchResponse.json();
  const results = searchData.results || [];

  const retrievedPages = await Promise.all(
    results.map((result) =>
      retrievePage(result, searchTerms)
    )
  );

  // Remove duplicate pages and irrelevant zero-score results.
  const uniquePages = new Map();

  for (const page of retrievedPages.filter(Boolean)) {
    if (page.relevanceScore <= 0) continue;

    const existing = uniquePages.get(page.id);

    if (
      !existing ||
      page.relevanceScore > existing.relevanceScore
    ) {
      uniquePages.set(page.id, page);
    }
  }

  const rankedDocuments = [...uniquePages.values()]
    .sort((a, b) => b.relevanceScore - a.relevanceScore);

  // Only strong evidence enters the primary knowledge section.
  const documents = rankedDocuments
    .filter((document) => document.isStrongMatch)
    .slice(0, MAX_PRIMARY_DOCUMENTS);

  const primaryIds = new Set(
    documents.map((document) => document.id)
  );

  // Weaker matches remain accessible separately.
  const relatedDocuments = rankedDocuments
    .filter(
      (document) =>
        !primaryIds.has(document.id) &&
        document.relevanceScore >= 2
    )
    .slice(0, MAX_RELATED_DOCUMENTS);

  return {
    success: true,
    searchTerm,
    searchTerms,
    spaceKey: SPACE_KEY,
    totalFound: rankedDocuments.length,
    documents,
    relatedDocuments,
    message: documents.length
      ? `Found ${documents.length} strongly relevant knowledge documents.`
      : "No strongly relevant knowledge documents were found."
  };
}
