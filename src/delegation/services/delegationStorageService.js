
import { kvs, WhereConditions } from "@forge/kvs";

const REQUEST_PREFIX = "eazi-delegation#";

export async function saveDelegationRequest(request) {
  const requestId = `DEL-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  const delegation = {
    requestId,
    delegatorAccountId: request.delegatorAccountId,
    delegatorName: request.delegatorName,
    delegateeAccountId: request.delegateeAccountId,
    delegateeEmail: request.delegateeEmail,
    delegateeDisplayName: request.delegateeDisplayName,
    startDate: request.startDate,
    endDate: request.endDate,
    projectKeys: request.projectKeys,
    reason: request.reason,
    instructions: request.instructions || "",
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
    decisionAt: null,
    decisionComment: null,
  };

  await kvs.set(
    `${REQUEST_PREFIX}${requestId}`,
    delegation,
    { keyPolicy: "FAIL_IF_EXISTS" }
  );

  return delegation;
}

export async function getDelegationsByUser(accountId, role = "delegator") {
  if (!accountId) {
    throw new Error("A valid Jira account ID is required.");
  }

  const results = await kvs
    .query()
    .where("key", WhereConditions.beginsWith(REQUEST_PREFIX))
    .limit(100)
    .getMany();

  const accountField =
    role === "delegatee"
      ? "delegateeAccountId"
      : "delegatorAccountId";

  return (results?.results || [])
  .map((item) => item.value)
    .filter((item) => item?.[accountField] === accountId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );
}

export async function getDelegationById(requestId) {
  if (!requestId) {
    throw new Error("Request ID is required.");
  }

  return await kvs.get(`${REQUEST_PREFIX}${requestId}`);
}

export async function updateDelegationRequest(requestId, updates) {
  if (!requestId) {
    throw new Error("Request ID is required.");
  }

  const key = `${REQUEST_PREFIX}${requestId}`;
  const existing = await kvs.get(key);

  if (!existing) {
    throw new Error("Delegation request not found.");
  }

  const updated = {
    ...existing,
    ...updates,
    // Never allow updates to overwrite ownership or decision fields.
    requestId: existing.requestId,
    delegatorAccountId: existing.delegatorAccountId,
    delegatorName: existing.delegatorName,
    status: existing.status,
    createdAt: existing.createdAt,
    decisionAt: existing.decisionAt,
    decisionComment: existing.decisionComment,
    updatedAt: new Date().toISOString(),
  };

  await kvs.set(key, updated);

  return updated;
}

export async function deleteDelegationRequest(requestId) {
  if (!requestId) {
    throw new Error("Request ID is required.");
  }

  const key = `${REQUEST_PREFIX}${requestId}`;
  const existing = await kvs.get(key);

  if (!existing) {
    throw new Error("Delegation request not found.");
  }

  await kvs.delete(key);

  return {
    success: true,
    requestId,
  };
}
export async function updateDelegationDecision(
  requestId,
  decision,
  comment
) {
  const key = `${REQUEST_PREFIX}${requestId}`;
  const existing = await kvs.get(key);

  if (!existing) {
    throw new Error("Delegation request not found.");
  }

  if (existing.status !== "PENDING") {
    throw new Error("This request has already been processed.");
  }

  const updated = {
    ...existing,
    status: decision,
    decisionAt: new Date().toISOString(),
    decisionComment: comment || "",
    updatedAt: new Date().toISOString(),
  };

  await kvs.set(key, updated);

  return updated;
}
