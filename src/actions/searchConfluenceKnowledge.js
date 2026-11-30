
import { searchConfluencePages } from "../services/confluenceService";

export async function searchConfluenceKnowledge(payload) {
  try {
    const searchTerm = String(
      payload?.searchTerm || ""
    ).trim();

    if (!searchTerm) {
      throw new Error("A search term is required.");
    }

    console.log(
      "Searching Confluence knowledge:",
      searchTerm
    );

    const result = await searchConfluencePages(searchTerm);

    console.log(
      "Confluence search completed. Documents:",
      result.documents.length
    );

    return result;

  } catch (error) {
    console.error(
      "IncidentIQ Confluence search error:",
      error
    );

    return {
      success: false,
      error: error.message,
    };
  }
}
