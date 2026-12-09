
import { invoke } from "@forge/bridge";

export async function searchDelegatees(query) {
  const response = await invoke("searchDelegatees", {
    query,
  });

  if (!response?.success) {
    throw new Error(
      response?.error || "Unable to search Jira users."
    );
  }

  return response.data;
}
export async function getIncomingDelegations() {
  const response = await invoke("getIncomingDelegations");

  if (!response?.success) {
    throw new Error(
      response?.error || "Unable to fetch incoming delegations."
    );
  }

  return response.data;
}