import { getCurrentJiraUser } from "../services/delegationJiraService";
import { getDelegationsByUser } from "../services/delegationStorageService";

export async function getRaisedDelegations() {
  const currentUser = await getCurrentJiraUser();

  if (!currentUser?.accountId) {
    throw new Error("Unable to identify the current Jira user.");
  }

  const delegations = await getDelegationsByUser(
    currentUser.accountId,
    "delegator"
  );

  return {
    success: true,
    data: delegations,
  };
}