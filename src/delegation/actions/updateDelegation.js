
import { getCurrentJiraUser } from "../services/delegationJiraService";
import {
  getDelegationById,
  updateDelegationRequest as updateStoredRequest,
} from "../services/delegationStorageService";

export async function updateDelegation(payload) {
  const currentUser = await getCurrentJiraUser();

  const { requestId, updates } = payload || {};

  if (!requestId) {
    throw new Error("Request ID is required.");
  }

  const existing = await getDelegationById(requestId);

  if (!existing) {
    throw new Error("Delegation request not found.");
  }

  if (existing.delegatorAccountId !== currentUser.accountId) {
    throw new Error("You can only edit requests you created.");
  }

  if (existing.status !== "PENDING") {
    throw new Error("Only pending requests can be edited.");
  }

  if (!updates || typeof updates !== "object") {
    throw new Error("Updated delegation details are required.");
  }

  const startDate = updates.startDate ?? existing.startDate;
  const endDate = updates.endDate ?? existing.endDate;
  const reason = String(updates.reason ?? existing.reason).trim();

  const projectKeys = updates.projectKeys ?? existing.projectKeys;
  const instructions = updates.instructions ?? existing.instructions;

  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    throw new Error("Invalid delegation dates.");
  }

  if (start < new Date(new Date().setHours(0, 0, 0, 0))) {
    throw new Error("Start date cannot be in the past.");
  }

  if (end < start) {
    throw new Error("End date must be on or after the start date.");
  }

  if (!Array.isArray(projectKeys) || projectKeys.length === 0) {
    throw new Error("Select at least one Jira project.");
  }

  if (!reason) {
    throw new Error("Delegation reason is required.");
  }

  const allowedUpdates = {
    startDate,
    endDate,
    projectKeys: [
      ...new Set(
        projectKeys.map((key) =>
          String(key).trim().toUpperCase()
        )
      ),
    ],
    reason,
    instructions: String(instructions || ""),
  };

  // Delegatee changes are supported only when a valid account ID is supplied.
  if (updates.delegateeAccountId !== undefined) {
    if (!updates.delegateeAccountId) {
      throw new Error("Please select a valid delegatee.");
    }

    if (updates.delegateeAccountId === currentUser.accountId) {
      throw new Error("You cannot delegate work to yourself.");
    }

    allowedUpdates.delegateeAccountId = updates.delegateeAccountId;
    allowedUpdates.delegateeDisplayName =
      String(updates.delegateeDisplayName || "").trim();
    allowedUpdates.delegateeEmail =
      updates.delegateeEmail || null;

    if (!allowedUpdates.delegateeDisplayName) {
      throw new Error("Delegatee name is required.");
    }
  }

  const updated = await updateStoredRequest(
    requestId,
    allowedUpdates
  );

  return {
    success: true,
    data: updated,
  };
}
