import * as assert from "assert";
import {
  diffSubissues,
  normalizeSubissues,
  parseIssueReference,
  issueUrl,
} from "../src/plugins/gh-issues/issueReferences";
import { findIssueReferences } from "../src/plugins/gh-issues/issueReferences";
import {
  formatIssueHintLabel,
  formatIssueHoverMarkdown,
  formatRelativeTime,
} from "../src/plugins/gh-issues/issueReferenceFormatting";

suite("issueReferences", () => {
  test("parseIssueReference: full reference", () => {
    // Arrange
    const text = "chriswblake/vscode-issues-as-code-testing#3";

    // Act
    const result = parseIssueReference(text);

    // Assert
    assert.deepStrictEqual(result, {
      owner: "chriswblake",
      repo: "vscode-issues-as-code-testing",
      number: 3,
    });
  });

  test("parseIssueReference: short form uses default repository", () => {
    // Arrange
    const text = "#7";

    // Act
    const result = parseIssueReference(text, "a/b");

    // Assert
    assert.deepStrictEqual(result, { owner: "a", repo: "b", number: 7 });
  });

  test("parseIssueReference: full url", () => {
    // Arrange
    const text = "https://github.com/a/b/issues/12";

    // Act
    const result = parseIssueReference(text);

    // Assert
    assert.deepStrictEqual(result, { owner: "a", repo: "b", number: 12 });
  });

  test("parseIssueReference: invalid text returns undefined", () => {
    // Arrange / Act
    const result = parseIssueReference("not-a-ref");

    // Assert
    assert.strictEqual(result, undefined);
  });

  test("normalizeSubissues: drops invalid and duplicate entries", () => {
    // Arrange
    const entries = ["a/b#1", "A/B#1", "junk", "#2"];

    // Act
    const result = normalizeSubissues(entries, "a/b");

    // Assert
    assert.deepStrictEqual(
      result.map((r) => `${r.owner}/${r.repo}#${r.number}`),
      ["A/B#1", "a/b#2"],
    );
  });

  test("diffSubissues: computes additions and removals", () => {
    // Arrange
    const desired = normalizeSubissues(["a/b#1", "a/b#2"]);
    const current = normalizeSubissues(["a/b#2", "a/b#3"]);

    // Act
    const { toAdd, toRemove } = diffSubissues(desired, current);

    // Assert
    assert.deepStrictEqual(
      toAdd.map((r) => r.number),
      [1],
    );
    assert.deepStrictEqual(
      toRemove.map((r) => r.number),
      [3],
    );
  });
});

suite("findIssueReferences", () => {
  test("findIssueReferences: detects url, shorthand and simple formats", () => {
    // Arrange
    const lines = [
      "see https://github.com/a/b/issues/3",
      "and c/d#4 plus #5",
      "ignore heading # 6 and x#7 and &#8",
    ];

    // Act
    const matches = findIssueReferences(lines, "e/f");

    // Assert
    assert.deepStrictEqual(
      matches.map((m) => [
        m.line,
        m.format,
        m.reference.owner,
        m.reference.number,
      ]),
      [
        [0, "url", "a", 3],
        [1, "shorthand", "c", 4],
        [1, "simple", "e", 5],
      ],
    );
  });

  test("findIssueReferences: simple format skipped without default repository", () => {
    // Arrange
    const lines = ["fixes #5"];

    // Act
    const matches = findIssueReferences(lines);

    // Assert
    assert.strictEqual(matches.length, 0);
  });
});

suite("issueReferenceFormatting", () => {
  test("formatIssueHintLabel: open issue", () => {
    // Arrange
    const issue = { state: "open" as const, title: "Fix it" };

    // Act
    const label = formatIssueHintLabel(issue);

    // Assert
    assert.strictEqual(label, "(☐ Fix it)");
  });

  test("formatIssueHintLabel: closed issue", () => {
    // Arrange
    const issue = { state: "closed" as const, title: "Fix it" };

    // Act
    const label = formatIssueHintLabel(issue);

    // Assert
    assert.strictEqual(label, "(✓ Fix it)");
  });

  test("formatIssueHoverMarkdown: includes all assignees and omits none", () => {
    // Arrange
    const now = new Date("2026-01-10T00:00:00Z");
    const issue = {
      state: "closed" as const,
      title: "Fix it",
      assignees: ["alice", "bob", "carol"],
      updated_at: "2026-01-08T00:00:00Z",
      html_url: "https://github.com/a/b/issues/3",
    };

    // Act
    const markdown = formatIssueHoverMarkdown(issue, now);

    // Assert
    assert.strictEqual(
      markdown,
      "**[Fix it](https://github.com/a/b/issues/3)**\n\n✓ Closed\n\n@alice, @bob, @carol\n\nLast modified 2 days ago",
    );
  });

  test("formatRelativeTime: under a minute", () => {
    // Arrange
    const now = new Date("2026-01-10T00:00:30Z");

    // Act
    const result = formatRelativeTime("2026-01-10T00:00:00Z", now);

    // Assert
    assert.strictEqual(result, "just now");
  });
});

suite("findIssueReferences – same line", () => {
  test("findIssueReferences: two references on one line", () => {
    // Arrange
    const lines = ["Please do #3 first then #4."];

    // Act
    const matches = findIssueReferences(lines, "a/b");

    // Assert
    assert.deepStrictEqual(
      matches.map((m) => [m.reference.number, m.start, m.end]),
      [
        [3, 10, 12],
        [4, 24, 26],
      ],
    );
  });
});
