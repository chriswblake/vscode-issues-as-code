import type * as vscodeType from "vscode";
import type { IssueLookup } from "./issueLookup";
import { formatIssueHoverMarkdown } from "./issueReferenceFormatting";
import { findIssueReferences } from "./issueReferences";
import { repositoryForFile, type IssueLinkTarget } from "./issueLinkTargets";

// Lazy vscode import so unit tests can run without a VS Code instance
function vscode(): typeof vscodeType {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("vscode");
}

/** Shows issue status, assignees and last-modified time when hovering a reference. */
export class IssueReferenceHoverProvider implements vscodeType.HoverProvider {
  private targets: IssueLinkTarget[] = [];

  constructor(private readonly lookup: IssueLookup) {}

  update(targets: IssueLinkTarget[]): void {
    this.targets = targets;
  }

  async provideHover(
    document: vscodeType.TextDocument,
    position: vscodeType.Position,
  ): Promise<vscodeType.Hover | undefined> {
    const repository = repositoryForFile(this.targets, document.uri.fsPath);
    const lineText = document.lineAt(position.line).text;
    const match = findIssueReferences([lineText], repository).find(
      (candidate) =>
        position.character >= candidate.start &&
        position.character <= candidate.end,
    );
    if (!match) {
      return undefined;
    }

    const issue = await this.lookup.getIssue(match.reference);
    if (!issue) {
      return undefined;
    }
    return new (vscode().Hover)(
      new (vscode().MarkdownString)(formatIssueHoverMarkdown(issue)),
      new (vscode().Range)(
        position.line,
        match.start,
        position.line,
        match.end,
      ),
    );
  }
}
