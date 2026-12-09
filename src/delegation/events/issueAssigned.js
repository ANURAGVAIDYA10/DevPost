import api, { route } from "@forge/api";

import {
  processAutomaticReassignment,
} from "../services/automaticReassignmentService";

export async function handleDelegationIssueAssigned(event) {
  try {
    console.log("EAZI DELEGATION - ISSUE EVENT RECEIVED");

    const issueKey = event?.issue?.key;

    if (!issueKey) {
      console.log("Issue key missing. Skipping.");
      return;
    }

    let previousAssignee = null;
    let newAssignee = null;
    let projectKey = event?.issue?.fields?.project?.key;

    // Check whether this event contains an assignee change.
    const assignmentChange = event?.changelog?.items?.find(
      (item) =>
        item.field === "assignee" ||
        item.fieldId === "assignee"
    );

    if (assignmentChange) {
      previousAssignee = assignmentChange.from || null;
      newAssignee = assignmentChange.to || null;
    } else {
      // For issue creation, retrieve the current issue details.
      console.log("No assignee change found. Fetching issue details.");

      const response = await api.asApp().requestJira(
        route`/rest/api/3/issue/${issueKey}?fields=assignee,project`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Unable to retrieve ${issueKey}: ${response.status}`
        );
      }

      const data = await response.json();

      newAssignee = data.fields?.assignee?.accountId || null;
      projectKey = data.fields?.project?.key || projectKey;
    }

    console.log("EAZI ISSUE DETAILS:", {
      issueKey,
      projectKey,
      previousAssignee,
      newAssignee,
    });

    if (!newAssignee) {
      console.log("Issue is unassigned. Skipping.");
      return;
    }

    const result = await processAutomaticReassignment({
      issueKey,
      projectKey,
      previousAssignee,
      newAssignee,
    });

    console.log("EAZI reassignment result:", result);

  } catch (error) {
    console.error("EAZI automatic reassignment failed:", error);
    throw error;
  }
}