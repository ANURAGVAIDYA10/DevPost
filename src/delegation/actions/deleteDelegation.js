
import { getCurrentJiraUser } from "../services/delegationJiraService";
import {
  getDelegationById,
  deleteDelegationRequest as deleteStoredRequest,
} from "../services/delegationStorageService";

export async function deleteDelegation(requestId) {
  const currentUser = await getCurrentJiraUser();

  if (!requestId) {
    throw new Error("Request ID is required.");
  }

  const existing = await getDelegationById(requestId);

  if (!existing) {
    throw new Error("Delegation request not found.");
  }

  if (existing.delegatorAccountId !== currentUser.accountId) {
    throw new Error("You can only delete requests you created.");
  }

  const allowedStatuses = ["PENDING", "APPROVED"];

  if (!allowedStatuses.includes(existing.status)) {
    throw new Error(
      "Only pending or approved delegation requests can be deleted."
    );
  }

  await deleteStoredRequest(requestId);

  console.log("EAZI: Delegation deleted:", {
    requestId,
    previousStatus: existing.status,
  });

  return {
    success: true,
    requestId,
    message: "Delegation deleted successfully.",
  };
}
