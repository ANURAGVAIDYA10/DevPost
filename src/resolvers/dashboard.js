
import {
  getIssueCount,
  getRecentIssues,
  getLinkedIssues,
} from "../services/jiraService";

import { mapLinkedIssues } from "../utils/jiraHelpers";

export function registerDashboardResolvers(resolver) {

  // ==========================================
  // GET DASHBOARD DATA
  // ==========================================

  resolver.define("getDashboardData", async (req) => {
    try {
      const projectKey = req.context?.extension?.project?.key;

      if (!projectKey) {
        throw new Error(
          "Unable to identify the current Jira project."
        );
      }

      console.log(
        "Loading IncidentIQ data for:",
        projectKey
      );

      const baseJql = `project = "${projectKey}"`;

      const [
        totalIssues,
        criticalIssues,
        openIssues,
        resolvedIssues,
        recentIssues,
      ] = await Promise.all([
        getIssueCount(baseJql),
        getIssueCount(`${baseJql} AND priority = Highest`),
        getIssueCount(`${baseJql} AND resolution IS EMPTY`),
        getIssueCount(`${baseJql} AND resolution IS NOT EMPTY`),
        getRecentIssues(projectKey),
      ]);

      return {
        success: true,
        projectKey,
        stats: {
          totalIssues,
          criticalIssues,
          openIssues,
          resolvedIssues,
        },
        recentIssues,
      };

    } catch (error) {
      console.error(
        "IncidentIQ dashboard error:",
        error
      );

      return {
        success: false,
        error: error.message,
      };
    }
  });


  // ==========================================
  // GET LINKED ISSUES
  // ==========================================

  resolver.define("getLinkedIssues", async (req) => {
    try {
      const issueKey = req.payload?.issueKey;

      if (!issueKey) {
        throw new Error("Issue key is required.");
      }

      const issueLinks = await getLinkedIssues(issueKey);

      const linkedIssues = mapLinkedIssues(issueLinks);

      return {
        success: true,
        sourceIssue: issueKey,
        total: linkedIssues.length,
        linkedIssues,
      };

    } catch (error) {
      console.error(
        "Incident correlation error:",
        error
      );

      return {
        success: false,
        error: error.message,
      };
    }
  });

}
