import type * as vscodeType from "vscode";
import type { IssueLookup } from "./issueLookup";
import {
  formatIssueHintLabel,
  formatIssueHoverMarkdown,
} from "./issueReferenceFormatting";
import { findIssueReferences, issueUrl } from "./issueReferences";
import { repositoryForFile, type IssueLinkTarget } from "./issueLinkTargets";

// Lazy vscode import so unit tests can run without a VS Code instance
function vscode(): typeof vscodeType {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("vscode");
}

/** Shows `(☐ Title)` / `(✓ Title)` inline after each issue reference. */
export class IssueReferenceInlayHintProvider
  implements vscodeType.InlayHintsProvider
{
  private targets: IssueLinkTarget[] = [];

  constructor(private readonly lookup: IssueLookup) {}

  update(targets: IssueLinkTarget[]): void {
    this.targets = targets;
  }

  async provideInlayHints(
    document: vscodeType.TextDocument,
    range: vscodeType.Range,
  ): Promise<vscodeType.InlayHint[]> {
    const lines = document.getText().split(/\r?\n/);
    const repository = repositoryForFile(this.targets, document.uri.fsPath);
    const visibleReferences = findIssueReferences(lines, repository).filter(
      (match) => match.line >= range.start.line && match.line <= range.end.line,
    );

    const hints = await Promise.all(
      visibleReferences.map(async (match) => {
        const issue = await this.lookup.getIssue(match.reference);
        if (!issue) {
          return undefined;
        }

        // Hovering shows details; clicking opens the issue in the browser
        const labelPart = new (vscode().InlayHintLabelPart)(
          formatIssueHintLabel(issue),
        );
        labelPart.tooltip = new (vscode().MarkdownString)(
          formatIssueHoverMarkdown(issue),
        );
        labelPart.command = {
          title: "Open issue in browser",
          command: "vscode.open",
          arguments: [vscode().Uri.parse(issueUrl(match.reference))],
        };
        const hint = new (vscode().InlayHint)(
          new (vscode().Position)(match.line, match.end),
          [labelPart],
        );
        hint.paddingLeft = true;
        return hint;
      }),
    );
    return hints.filter((hint): hint is vscodeType.InlayHint => !!hint);
  }
}
