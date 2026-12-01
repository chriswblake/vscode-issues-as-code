// ---------------------------------------------------------------------------
// Sub-issue reference helpers ("owner/repo#number")
// ---------------------------------------------------------------------------

export interface SubissueReference {
  owner: string;
  repo: string;
  number: number;
}

export const SUBISSUE_REFERENCE_PATTERN = /([\w.-]+)\/([\w.-]+)#(\d+)/;

/** Parses "owner/repo#number"; "#number" resolves against the default repository. */
export function parseSubissueReference(
  text: string, //
  defaultRepository?: string,
): SubissueReference | undefined {
  const trimmed = text.trim();
  const full = new RegExp(`^${SUBISSUE_REFERENCE_PATTERN.source}$`).exec(
    trimmed,
  );
  if (full) {
    return { owner: full[1], repo: full[2], number: parseInt(full[3], 10) };
  }

  const short = /^#(\d+)$/.exec(trimmed);
  const [owner, repo] = (defaultRepository ?? "").split("/");
  if (short && owner && repo) {
    return { owner, repo, number: parseInt(short[1], 10) };
  }
  return undefined;
}

export function formatSubissueReference(reference: SubissueReference): string {
  return `${reference.owner}/${reference.repo}#${reference.number}`;
}

export function subissueUrl(reference: SubissueReference): string {
  return `https://github.com/${reference.owner}/${reference.repo}/issues/${reference.number}`;
}

/** Normalizes frontmatter entries to unique, valid references (case-insensitive). */
export function normalizeSubissues(
  entries: unknown[], //
  defaultRepository?: string,
): SubissueReference[] {
  const unique = new Map<string, SubissueReference>();
  for (const entry of entries) {
    const reference = parseSubissueReference(String(entry), defaultRepository);
    if (reference) {
      unique.set(formatSubissueReference(reference).toLowerCase(), reference);
    }
  }
  return [...unique.values()];
}

/** Computes which references must be added to / removed from the remote set. */
export function diffSubissues(
  desired: SubissueReference[], //
  current: SubissueReference[],
): { toAdd: SubissueReference[]; toRemove: SubissueReference[] } {
  const key = (reference: SubissueReference) =>
    formatSubissueReference(reference).toLowerCase();
  const desiredKeys = new Set(desired.map(key));
  const currentKeys = new Set(current.map(key));
  return {
    toAdd: desired.filter((reference) => !currentKeys.has(key(reference))),
    toRemove: current.filter((reference) => !desiredKeys.has(key(reference))),
  };
}
