import type * as vscodeType from "vscode";
import { findIssueReferences, issueUrl } from "./issueReferences";
import { repositoryForFile, type IssueLinkTarget } from "./issueLinkTargets";

// Lazy vscode import so unit tests can run without a VS Code instance
function vscode(): typeof vscodeType {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("vscode");
}

/** Makes shorthand (`owner/repo#N`) and simple (`#N`) issue references clickable. */
export class IssueReferenceLinkProvider
  implements vscodeType.DocumentLinkProvider
{
  private targets: IssueLinkTarget[] = [];

  update(targets: IssueLinkTarget[]): void {
    this.targets = targets;
  }

  provideDocumentLinks(
    document: vscodeType.TextDocument,
  ): vscodeType.DocumentLink[] {
    const lines = document.getText().split(/\r?\n/);
    const repository = repositoryForFile(this.targets, document.uri.fsPath);

    // Full URLs are already linkified by VS Code
    return findIssueReferences(lines, repository)
      .filter((match) => match.format !== "url")
      .map(
        ({ line, start, end, reference }) =>
          new (vscode().DocumentLink)(
            new (vscode().Range)(line, start, line, end),
            vscode().Uri.parse(issueUrl(reference)),
          ),
      );
  }
}
