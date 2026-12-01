import type { IssueData } from "./githubClient";

// Inlay hints and hovers cannot render codicons, so plain symbols are used
const OPEN_SYMBOL = "☐";
const CLOSED_SYMBOL = "✓";

// ---------------------------------------------------------------------------
// Inline hint
// ---------------------------------------------------------------------------

/** e.g. `(☐ Issue Title)` */
export function formatIssueHintLabel(
  issue: Pick<IssueData, "state" | "title">,
): string {
  const symbol = issue.state === "closed" ? CLOSED_SYMBOL : OPEN_SYMBOL;
  return `(${symbol} ${issue.title})`;
}

// ---------------------------------------------------------------------------
// Hover details
// ---------------------------------------------------------------------------

/** Formats a timestamp as a short relative time (e.g. "3 days ago"). */
export function formatRelativeTime(
  isoTimestamp: string, //
  now: Date = new Date(),
): string {
  const seconds = Math.max(
    0,
    Math.floor((now.getTime() - new Date(isoTimestamp).getTime()) / 1000),
  );
  const units: Array<[string, number]> = [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, unitSeconds] of units) {
    const count = Math.floor(seconds / unitSeconds);
    if (count >= 1) {
      return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
    }
  }
  return "just now";
}

/** Markdown shown when hovering an issue reference. */
export function formatIssueHoverMarkdown(
  issue: Pick<
    IssueData,
    "state" | "title" | "assignees" | "updated_at" | "html_url"
  >,
  now: Date = new Date(),
): string {
  const status = issue.state === "closed" ? "✓ Closed" : "☐ Open";
  const lines = [`**[${issue.title}](${issue.html_url})**`, status];
  if (issue.assignees.length > 0) {
    lines.push(issue.assignees.map((login) => `@${login}`).join(", "));
  }
  lines.push(`Last modified ${formatRelativeTime(issue.updated_at, now)}`);
  return lines.join("\n\n");
}
