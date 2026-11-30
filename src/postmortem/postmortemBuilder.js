
import { collectPostmortemData } from "./postmortemCollector";
import { generatePostmortemSections } from "./postmortemGenerator";

export async function buildPostmortem(
  issueKey,
  rcaReport = null,
  resolutionPlan = null
) {
  const data = await collectPostmortemData(
    issueKey,
    rcaReport,
    resolutionPlan
  );

  const report = generatePostmortemSections(data);

  return {
    success: true,
    postmortem: {
      id: `postmortem-${issueKey}-${Date.now()}`,
      issueKey,
      title: `Incident Postmortem - ${issueKey}`,
      status: "DRAFT",
      report,
      generatedAt: new Date().toISOString(),
    },
  };
}
