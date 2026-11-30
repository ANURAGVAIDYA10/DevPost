
export function extractDescription(description) {
  if (!description) return "";

  if (typeof description === "string") {
    return description;
  }

  const extractText = (node) => {
    if (!node) return "";

    let text = node.text || "";

    if (node.content) {
      text += node.content.map(extractText).join(" ");
    }

    return text;
  };

  return extractText(description).trim();
}

export function mapLinkedIssues(issueLinks = []) {
  return issueLinks
    .map((link) => {
      const isOutward = Boolean(link.outwardIssue);
      const issue = link.outwardIssue ?? link.inwardIssue;

      if (!issue) return null;

      return {
        key: issue.key,
        summary: issue.fields?.summary ?? "No summary",
        issueType: issue.fields?.issuetype?.name ?? "Unknown",
        status: issue.fields?.status?.name ?? "Unknown",
        priority: issue.fields?.priority?.name ?? "Unassigned",
        linkType: link.type?.name ?? "Related",
        relationship: link.type?.name ?? "Related",
        direction: isOutward ? "outward" : "inward",
      };
    })
    .filter(Boolean);
}
