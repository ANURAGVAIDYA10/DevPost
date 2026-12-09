import { invoke } from "@forge/bridge";

export async function getMyDelegationWorkload() {
  const response = await invoke("getMyDelegationWorkload");

  if (!response?.success) {
    throw new Error(
      response?.error || "Unable to fetch Jira workload."
    );
  }

  return response.data;
}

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

export async function createDelegationRequest(request) {
  const response = await invoke("createDelegation", request);

  if (!response?.success) {
    throw new Error(
      response?.error || "Unable to create delegation request."
    );
  }

  return response.data;
}
export async function getRaisedDelegations() {
  const response = await invoke("getRaisedDelegations");

  if (!response?.success) {
    throw new Error(
      response?.error || "Unable to fetch raised delegations."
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
export async function decideDelegation(requestId, decision, comment = "") {
  const response = await invoke("decideDelegation", {
    requestId,
    decision,
    comment,
  });

  if (!response?.success) {
    throw new Error(
      response?.error || "Unable to process delegation decision."
    );
  }

  return response.data;
}

export async function updateDelegationRequest(requestId, updates) {
  const response = await invoke("updateDelegation", {
    requestId,
    updates,
  });

  if (!response?.success) {
    throw new Error(
      response?.error || "Unable to update delegation request."
    );
  }

  return response.data;
}

export async function deleteDelegationRequest(requestId) {
  const response = await invoke("deleteDelegation", {
    requestId,
  });

  if (!response?.success) {
    throw new Error(
      response?.error || "Unable to delete delegation request."
    );
  }

  return response;
}
