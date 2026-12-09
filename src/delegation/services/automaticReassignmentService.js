
import api, { route } from "@forge/api";
import { getDelegationsByUser } from "./delegationStorageService";
import { saveReassignmentAudit } from "./delegationAuditService";

/**
 * Checks whether a delegation is approved, within its active dates,
 * and applies to the issue's project.
 *
 * projectKeys = ["ALL"]       -> All Jira projects
 * projectKeys = ["FI", "FP"]  -> Only selected projects
 */
function isDelegationActive(delegation, projectKey) {
  const today = new Date().toISOString().slice(0, 10);

  const projects = Array.isArray(delegation.projectKeys)
    ? delegation.projectKeys.map((key) =>
        String(key).trim().toUpperCase()
      )
    : [];

  const normalizedProjectKey = String(projectKey).trim().toUpperCase();

  const appliesToAllProjects = projects.includes("ALL");
  const appliesToSelectedProject = projects.includes(
    normalizedProjectKey
  );

  const isApproved = delegation.status === "APPROVED";

  const isWithinDateRange =
    delegation.startDate <= today &&
    delegation.endDate >= today;

  return (
    isApproved &&
    isWithinDateRange &&
    (appliesToAllProjects || appliesToSelectedProject)
  );
}

export async function processAutomaticReassignment({
  issueKey,
  projectKey,
  previousAssignee,
  newAssignee,
}) {
  try {
    // Validate issue assignment details.
    if (!issueKey || !projectKey || !newAssignee) {
      console.log("EAZI: Missing assignment details. Skipping.");

      return {
        success: false,
        reason: "MISSING_DETAILS",
      };
    }

    // Avoid unnecessary reassignment.
    if (newAssignee === previousAssignee) {
      return {
        success: false,
        reason: "ASSIGNEE_UNCHANGED",
      };
    }

    console.log("EAZI: Checking delegation for issue:", {
      issueKey,
      projectKey,
      newAssignee,
    });

    // Find delegation requests raised by the newly assigned user.
    const delegations = await getDelegationsByUser(
      newAssignee,
      "delegator"
    );

    console.log(
      "EAZI: Delegations found:",
      delegations.map((delegation) => ({
        requestId: delegation.requestId,
        status: delegation.status,
        projectKeys: delegation.projectKeys,
        startDate: delegation.startDate,
        endDate: delegation.endDate,
      }))
    );

    // Find an approved, active delegation matching this project.
    const activeDelegation = delegations.find((delegation) =>
      isDelegationActive(delegation, projectKey)
    );

    if (!activeDelegation) {
      console.log(
        "EAZI: No active approved delegation found:",
        issueKey
      );

      return {
        success: false,
        reason: "NO_ACTIVE_DELEGATION",
      };
    }

    const delegateeAccountId =
      activeDelegation.delegateeAccountId;

    // Validate delegatee.
    if (
      !delegateeAccountId ||
      delegateeAccountId === newAssignee
    ) {
      console.log("EAZI: Invalid delegatee. Skipping reassignment.");

      return {
        success: false,
        reason: "INVALID_DELEGATEE",
      };
    }

    // Reassign the issue using the app's Jira permissions.
    const response = await api.asApp().requestJira(
      route`/rest/api/3/issue/${issueKey}/assignee`,
      {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          accountId: delegateeAccountId,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Unable to reassign ${issueKey}: ${response.status} - ${errorText}`
      );
    }

    // Save audit information after successful reassignment.
    await saveReassignmentAudit({
      requestId: activeDelegation.requestId,
      issueKey,
      projectKey,
      originalAssignee: newAssignee,
      delegateeAccountId,
      previousAssignee,
      reassignedAt: new Date().toISOString(),
    });

    console.log(
      `EAZI: ${issueKey} successfully reassigned to delegatee.`
    );

    return {
      success: true,
      issueKey,
      requestId: activeDelegation.requestId,
      delegateeAccountId,
    };
  } catch (error) {
    console.error(
      "EAZI: Automatic reassignment failed:",
      error
    );

    throw error;
  }
}
