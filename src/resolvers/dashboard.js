
import { kvs } from "@forge/kvs";

import {
  getIssueCount,
  getRecentIssuesForProjects,
  getAccessibleProjects,
  getLinkedIssues,
  getIncidentAnalytics,
} from "../services/jiraService";

import { mapLinkedIssues } from "../utils/jiraHelpers";

const RESOLVED_INCIDENTS_INDEX_KEY =
  "incidentiq:resolution-planner:resolved-incidents";

export function registerDashboardResolvers(resolver) {

  // ==========================================
  // GET DASHBOARD DATA - ALL ACCESSIBLE PROJECTS
  // ==========================================

  resolver.define("getDashboardData", async () => {
    try {
      console.log(
        "Loading IncidentIQ data across all accessible projects"
      );

      const projects = await getAccessibleProjects();

      const projectKeys = projects
        .map((project) => project.key)
        .filter((key) => /^[A-Z][A-Z0-9_]*$/.test(key));

      if (projectKeys.length === 0) {
        return {
          success: true,
          projectKey: "ALL",
          projectCount: 0,
          projects: [],
          stats: {
            totalIssues: 0,
            criticalIssues: 0,
            openIssues: 0,
            resolvedIssues: 0,
          },
          recentIssues: [],
        };
      }

      const projectList = projectKeys
        .map((key) => `"${key}"`)
        .join(", ");

      const baseJql = `project in (${projectList})`;

      // Retrieve the persistent Resolution Planner records.
      const resolvedRecords =
        (await kvs.get(RESOLVED_INCIDENTS_INDEX_KEY)) || [];

      const accessibleResolvedIncidents = (
        Array.isArray(resolvedRecords) ? resolvedRecords : []
      ).filter((record) => {
        if (
          !record?.key ||
          record.closedByResolutionPlanner !== true
        ) {
          return false;
        }

        const projectKey = record.key.split("-")[0];

        return (
          projectKeys.includes(projectKey) &&
          record.statusCategory === "done"
        );
      });

      // Count unique incidents only.
      const resolvedIssueKeys = new Set(
        accessibleResolvedIncidents.map((record) => record.key)
      );

      const [
        totalIssues,
        criticalIssues,
        openIssues,
        recentIssues,
      ] = await Promise.all([
        getIssueCount(baseJql),
        getIssueCount(`${baseJql} AND priority = Highest`),
        getIssueCount(`${baseJql} AND resolution IS EMPTY`),
        getRecentIssuesForProjects(projectKeys),
      ]);

      const resolvedIssues = resolvedIssueKeys.size;

      console.log(
        "IncidentIQ Resolution Planner resolved issue count:",
        resolvedIssues
      );

      return {
        success: true,
        projectKey: "ALL",
        projectCount: projects.length,
        projects,
        stats: {
          totalIssues,
          criticalIssues,
          openIssues,
          resolvedIssues,
        },
        recentIssues,
      };

    } catch (error) {
      console.error("IncidentIQ dashboard error:", error);

      return {
        success: false,
        error:
          error.message || "Unable to load dashboard data.",
      };
    }
  });


  // ==========================================
  // GET INCIDENT ANALYTICS
  // ==========================================

  resolver.define("getIncidentAnalytics", async () => {
    try {
      const projects = await getAccessibleProjects();

      const analytics = await getIncidentAnalytics(projects);

      return {
        success: true,
        analytics,
      };

    } catch (error) {
      console.error("Incident analytics error:", error);

      return {
        success: false,
        error:
          error.message || "Unable to load incident analytics.",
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
      console.error("Incident correlation error:", error);

      return {
        success: false,
        error:
          error.message || "Unable to retrieve linked issues.",
      };
    }
  });

}
