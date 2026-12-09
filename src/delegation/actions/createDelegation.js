
import { getCurrentJiraUser } from "../services/delegationJiraService";
import { saveDelegationRequest } from "../services/delegationStorageService";

export async function createDelegation(request) {
  const delegator = await getCurrentJiraUser();
  console.log("CREATE DELEGATION - CURRENT USER:", {
  accountId: delegator.accountId,
  displayName: delegator.displayName,
});

console.log("CREATE DELEGATION - SELECTED DELEGATEE:", {
  accountId: request.delegateeAccountId,
  displayName: request.delegateeDisplayName,
});

  if (!request?.delegateeAccountId) {
    throw new Error("Please select a delegatee.");
  }

  if (request.delegateeAccountId === delegator.accountId) {
    throw new Error("You cannot delegate work to yourself.");
  }

  if (!request.startDate || !request.endDate) {
    throw new Error("Start date and end date are required.");
  }

  const start = new Date(`${request.startDate}T00:00:00`);
  const end = new Date(`${request.endDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    throw new Error("Invalid delegation dates.");
  }

  if (start < today) {
    throw new Error("Start date cannot be in the past.");
  }

  if (end < start) {
    throw new Error("End date must be on or after the start date.");
  }

  if (
    !Array.isArray(request.projectKeys) ||
    request.projectKeys.length === 0
  ) {
    throw new Error("Select at least one Jira project.");
  }

  if (!request.reason?.trim()) {
    throw new Error("Delegation reason is required.");
  }

  const delegation = await saveDelegationRequest({
    ...request,
    delegatorAccountId: delegator.accountId,
    delegatorName: delegator.displayName,
    projectKeys: [
      ...new Set(
        request.projectKeys.map((key) =>
          String(key).trim().toUpperCase()
        )
      ),
    ],
  });

  return {
    success: true,
    data: delegation,
  };
}
