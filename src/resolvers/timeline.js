import { collectIncidentTimeline } from "../timeline/eventCollector";
import { buildIncidentTimeline } from "../timeline/timelineBuilder";

export function registerTimelineResolvers(resolver) {
  resolver.define("getIncidentTimeline", async (req) => {
    try {
      const issueKey = String(
        req.payload?.issueKey || ""
      ).trim();

      if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
        throw new Error(
          "A valid Jira issue key is required, for example FI-1."
        );
      }

      console.log(
        "IncidentIQ Timeline started for:",
        issueKey
      );

      const collection = await collectIncidentTimeline(issueKey);

      const timeline = buildIncidentTimeline(collection);

      console.log(
        "IncidentIQ Timeline completed:",
        issueKey,
        "Events:",
        timeline.totalEvents
      );

      return timeline;

    } catch (error) {
      console.error(
        "IncidentIQ Timeline error:",
        error
      );

      return {
        success: false,
        error: error.message,
      };
    }
  });
}