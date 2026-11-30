
export function extractConfluenceText(node) {
  if (!node) return "";

  if (typeof node === "string") {
    return node;
  }

  if (Array.isArray(node)) {
    return node.map(extractConfluenceText).join(" ");
  }

  return [
    node.text || "",
    ...(node.content || []).map(extractConfluenceText),
  ].join(" ");
}
