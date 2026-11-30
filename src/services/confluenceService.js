
import api, { route } from "@forge/api";
import { extractConfluenceText } from "../utils/confluenceHelpers";

export async function searchConfluencePages(searchTerm) {
  // Search within the IncidentIQ knowledge base.
  const cql = `space = "DKB" AND type = page`;

  const searchResponse = await api.asApp().requestConfluence(
    route`/wiki/rest/api/search?cql=${cql}&limit=5`,
    {
      headers: {
        Accept: "application/json",
      },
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

  // Retrieve full content of the matching pages.
  const pages = await Promise.all(
    results.slice(0, 5).map(async (result) => {
      const contentId = result.content?.id;

      if (!contentId) {
        return null;
      }

      const pageResponse = await api.asApp().requestConfluence(
        route`/wiki/api/v2/pages/${contentId}?body-format=storage`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!pageResponse.ok) {
        console.error(
          `Could not retrieve Confluence page ${contentId}:`,
          pageResponse.status
        );

        return null;
      }

      const page = await pageResponse.json();

      return {
        id: page.id,
        title: page.title,
        spaceKey: "DKB",
        url: result.url || null,
        content: extractConfluenceText(
          page.body?.storage?.value || ""
        ).slice(0, 12000),
      };
    })
  );

  const documents = pages.filter(Boolean);

  return {
    success: true,
    searchTerm,
    spaceKey: "DKB",
    totalFound: results.length,
    documents,
    message: documents.length
      ? `Retrieved ${documents.length} Confluence knowledge documents.`
      : "No matching Confluence documents were found in DKB.",
  };
}
