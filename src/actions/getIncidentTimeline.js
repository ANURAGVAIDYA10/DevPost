
import { collectIncidentTimeline } from "../timeline/eventCollector";
import { buildIncidentTimeline } from "../timeline/timelineBuilder";

export async function getIncidentTimelineAction(payload) {
  try {
    const issueKey = String(payload?.issueKey || "").trim();

    if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
      throw new Error(
        "A valid Jira issue key is required, for example FI-1."
      );
    }

    console.log("Rovo retrieving incident timeline:", issueKey);

    const collection = await collectIncidentTimeline(issueKey);
    const timeline = buildIncidentTimeline(collection);

    return timeline;

  } catch (error) {
    console.error("Rovo timeline action error:", error);

    return {
      success: false,
      error: error.message || "Unable to retrieve incident timeline.",
    };
  }
}
