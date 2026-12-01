import type * as vscodeType from "vscode";
import {
  SUBISSUE_REFERENCE_PATTERN,
  parseSubissueReference,
  subissueUrl,
} from "./subissueReferences";

// Lazy vscode import so unit tests can run without a VS Code instance
function vscode(): typeof vscodeType {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("vscode");
}

const SUBISSUE_LINE_PATTERN = new RegExp(
  `^\\s*-\\s+(${SUBISSUE_REFERENCE_PATTERN.source})\\s*$`,
);

/** Finds subissue entries inside the `subissues:` list of the gh-issues frontmatter. */
export function findSubissueLinks(
  lines: string[], //
): Array<{ line: number; start: number; end: number; url: string }> {
  const links: Array<{
    line: number;
    start: number;
    end: number;
    url: string;
  }> = [];

  // Frontmatter bounds
  if (lines[0]?.trim() !== "---") {
    return links;
  }
  let inSubissues = false;
  for (let line = 1; line < lines.length; line++) {
    const text = lines[line];
    if (text.trim() === "---") {
      break;
    }

    // List tracking
    if (/^\s*subissues:\s*$/.test(text)) {
      inSubissues = true;
      continue;
    }
    if (!inSubissues) {
      continue;
    }
    const match = SUBISSUE_LINE_PATTERN.exec(text);
    if (!match) {
      if (text.trim() !== "") {
        inSubissues = false;
      }
      continue;
    }

    // Link creation
    const reference = parseSubissueReference(match[1]);
    if (reference) {
      const start = text.indexOf(match[1]);
      links.push({
        line,
        start,
        end: start + match[1].length,
        url: subissueUrl(reference),
      });
    }
  }
  return links;
}

/** Makes subissue references in frontmatter clickable (opens in browser). */
export class SubissueLinkProvider implements vscodeType.DocumentLinkProvider {
  provideDocumentLinks(
    document: vscodeType.TextDocument,
  ): vscodeType.DocumentLink[] {
    const lines = document.getText().split(/\r?\n/);
    return findSubissueLinks(lines).map(
      ({ line, start, end, url }) =>
        new (vscode().DocumentLink)(
          new (vscode().Range)(line, start, line, end),
          vscode().Uri.parse(url),
        ),
    );
  }
}
