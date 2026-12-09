import { getCurrentJiraUser } from "../services/delegationJiraService";
import {
  getDelegationById,
  updateDelegationDecision,
} from "../services/delegationStorageService";

export async function decideDelegation(payload) {
  const currentUser = await getCurrentJiraUser();

  const requestId = String(payload?.requestId || "").trim();
  const decision = String(payload?.decision || "").toUpperCase();
  const comment = String(payload?.comment || "").trim();

  if (!requestId) {
    throw new Error("Request ID is required.");
  }

  if (!["APPROVED", "REJECTED"].includes(decision)) {
    throw new Error("Invalid decision.");
  }

  const request = await getDelegationById(requestId);

  if (!request) {
    throw new Error("Delegation request not found.");
  }

  if (request.delegateeAccountId !== currentUser.accountId) {
    throw new Error("You are not authorized to decide this request.");
  }

  if (request.status !== "PENDING") {
    throw new Error("This request has already been processed.");
  }

  const updated = await updateDelegationDecision(
  requestId,
  decision,
  comment
);

  return {
    success: true,
    data: updated,
  };
}