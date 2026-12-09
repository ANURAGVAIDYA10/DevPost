
import api, { route } from "@forge/api";

export async function searchDelegatees(searchText) {
  const query = String(searchText || "").trim();

  if (query.length < 3) {
    return [];
  }

  const response = await api.asUser().requestJira(
    route`/rest/api/3/user/search?query=${query}&startAt=0&maxResults=10`,
    {
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Unable to search Jira users: ${response.status} - ${errorText}`
    );
  }

  const users = await response.json();

  return users
    .filter((user) => user.accountType === "atlassian")
    .map((user) => ({
      accountId: user.accountId,
      displayName: user.displayName,
      emailAddress: user.emailAddress || null,
      avatarUrl: user.avatarUrls?.["48x48"] || null,
    }));
}
