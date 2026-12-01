import * as assert from "assert";
import {
  diffSubissues,
  normalizeSubissues,
  parseSubissueReference,
  subissueUrl,
} from "../src/plugins/gh-issues/subissueReferences";
import { findSubissueLinks } from "../src/plugins/gh-issues/subissueLinkProvider";

suite("subissueReferences", () => {
  test("parseSubissueReference: full reference", () => {
    // Arrange
    const text = "chriswblake/vscode-issues-as-code-testing#3";

    // Act
    const result = parseSubissueReference(text);

    // Assert
    assert.deepStrictEqual(result, {
      owner: "chriswblake",
      repo: "vscode-issues-as-code-testing",
      number: 3,
    });
  });

  test("parseSubissueReference: short form uses default repository", () => {
    // Arrange
    const text = "#7";

    // Act
    const result = parseSubissueReference(text, "a/b");

    // Assert
    assert.deepStrictEqual(result, { owner: "a", repo: "b", number: 7 });
  });

  test("parseSubissueReference: invalid text returns undefined", () => {
    // Arrange / Act
    const result = parseSubissueReference("not-a-ref");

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

suite("subissueLinkProvider", () => {
  test("findSubissueLinks: links only entries in the subissues list", () => {
    // Arrange
    const lines = [
      "---",
      "gh-issues:",
      "  labels:",
      "    - a/b#9",
      "  subissues:",
      "    - a/b#1",
      "    - c/d#2",
      "  assignees: []",
      "---",
      "- a/b#5",
    ];

    // Act
    const links = findSubissueLinks(lines);

    // Assert
    assert.deepStrictEqual(
      links.map((l) => [l.line, l.url]),
      [
        [5, subissueUrl({ owner: "a", repo: "b", number: 1 })],
        [6, "https://github.com/c/d/issues/2"],
      ],
    );
    assert.strictEqual(links[0].start, 6);
  });
});
