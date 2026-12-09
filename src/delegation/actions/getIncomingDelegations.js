import { getCurrentJiraUser } from "../services/delegationJiraService";
import { getDelegationsByUser } from "../services/delegationStorageService";

export async function getIncomingDelegations() {
  const currentUser = await getCurrentJiraUser();

  console.log("INCOMING REQUEST - CURRENT USER:", {
    accountId: currentUser.accountId,
    displayName: currentUser.displayName,
  });

  const delegations = await getDelegationsByUser(
    currentUser.accountId,
    "delegatee"
  );

  console.log("INCOMING REQUEST - MATCHED REQUESTS:", delegations);

  return {
    success: true,
    data: delegations,
  };
}