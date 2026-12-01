// ---------------------------------------------------------------------------
// Issue reference helpers
// ---------------------------------------------------------------------------

export interface IssueReference {
  owner: string;
  repo: string;
  number: number;
}

/**
 * Parses a whole string as a url, shorthand ("owner/repo#N") or simple ("#N")
 * reference; "#N" resolves against the default repository.
 */
export function parseIssueReference(
  text: string, //
  defaultRepository?: string,
): IssueReference | undefined {
  const trimmed = text.trim();
  const [match] = findIssueReferences([trimmed], defaultRepository);
  return match?.start === 0 && match.end === trimmed.length
    ? match.reference
    : undefined;
}

export function formatIssueReference(reference: IssueReference): string {
  return `${reference.owner}/${reference.repo}#${reference.number}`;
}

export function issueUrl(reference: IssueReference): string {
  return `https://github.com/${reference.owner}/${reference.repo}/issues/${reference.number}`;
}

// ---------------------------------------------------------------------------
// Sub-issue list helpers
// ---------------------------------------------------------------------------

/** Normalizes frontmatter entries to unique, valid references (case-insensitive). */
export function normalizeSubissues(
  entries: unknown[], //
  defaultRepository?: string,
): IssueReference[] {
  const unique = new Map<string, IssueReference>();
  for (const entry of entries) {
    const reference = parseIssueReference(String(entry), defaultRepository);
    if (reference) {
      unique.set(formatIssueReference(reference).toLowerCase(), reference);
    }
  }
  return [...unique.values()];
}

/** Computes which references must be added to / removed from the remote set. */
export function diffSubissues(
  desired: IssueReference[], //
  current: IssueReference[],
): { toAdd: IssueReference[]; toRemove: IssueReference[] } {
  const key = (reference: IssueReference) =>
    formatIssueReference(reference).toLowerCase();
  const desiredKeys = new Set(desired.map(key));
  const currentKeys = new Set(current.map(key));
  return {
    toAdd: desired.filter((reference) => !currentKeys.has(key(reference))),
    toRemove: current.filter((reference) => !desiredKeys.has(key(reference))),
  };
}

// ---------------------------------------------------------------------------
// Issue reference detection in text (url, shorthand, simple)
// ---------------------------------------------------------------------------

export type IssueReferenceFormat = "url" | "shorthand" | "simple";

export interface IssueReferenceMatch {
  line: number;
  start: number;
  end: number;
  format: IssueReferenceFormat;
  reference: IssueReference;
}

const ISSUE_REFERENCE_SCAN_PATTERN =
  /https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/issues\/(\d+)|(?<![\w./#-])([\w.-]+)\/([\w.-]+)#(\d+)|(?<![\w/&#])#(\d+)\b/g;

/**
 * Finds GitHub issue references in text. `#N` resolves against the default
 * repository and is skipped when none is known.
 */
export function findIssueReferences(
  lines: string[], //
  defaultRepository?: string,
): IssueReferenceMatch[] {
  const [defaultOwner, defaultRepo] = (defaultRepository ?? "").split("/");
  const matches: IssueReferenceMatch[] = [];

  lines.forEach((text, line) => {
    for (const match of text.matchAll(ISSUE_REFERENCE_SCAN_PATTERN)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (match[1]) {
        const reference = {
          owner: match[1],
          repo: match[2],
          number: +match[3],
        };
        matches.push({ line, start, end, format: "url", reference });
      } else if (match[4]) {
        const reference = {
          owner: match[4],
          repo: match[5],
          number: +match[6],
        };
        matches.push({ line, start, end, format: "shorthand", reference });
      } else if (defaultOwner && defaultRepo) {
        const reference = {
          owner: defaultOwner,
          repo: defaultRepo,
          number: +match[7],
        };
        matches.push({ line, start, end, format: "simple", reference });
      }
    }
  });
  return matches;
}
