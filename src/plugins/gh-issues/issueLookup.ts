import type { GitHubClient, IssueData } from "./githubClient";
import { formatIssueReference, type IssueReference } from "./issueReferences";

const CACHE_TTL_MS = 5 * 60 * 1000;

/** Fetches issues for references, caching results (including failures) briefly. */
export class IssueLookup {
  private cache = new Map<
    string,
    { issue: IssueData | null; expiresAt: number }
  >();

  constructor(private readonly client: GitHubClient) {}

  async getIssue(reference: IssueReference): Promise<IssueData | null> {
    const key = formatIssueReference(reference).toLowerCase();
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.issue;
    }

    let issue: IssueData | null = null;
    try {
      issue = await this.client.getIssue(
        reference.owner,
        reference.repo,
        reference.number,
      );
    } catch {
      issue = null;
    }
    this.cache.set(key, { issue, expiresAt: Date.now() + CACHE_TTL_MS });
    return issue;
  }
}
