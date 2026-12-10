import TurndownService from "turndown";

/** Converts editor HTML to Markdown for export. Underline has no Markdown syntax, so it is kept as <u>. */
export function htmlToMarkdown(html: string) {
  const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });
  td.keep(["u"]);
  return td.turndown(html);
}
