import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildFallbackFact,
  fallbackKnowledgePatch,
  mergeKnowledgePatch,
  parseKnowledgePatchDraft,
} from "./knowledge-patch";

describe("parseKnowledgePatchDraft", () => {
  it("parses a normal draft", () => {
    const draft = parseKnowledgePatchDraft(
      `{"section":"Fun facts","markdown":"Pat likes green tea.","private":false}`,
    );
    assert.equal(draft.section, "Fun facts");
    assert.equal(draft.markdown, "Pat likes green tea.");
    assert.equal(draft.private, false);
  });

  it("marks private drafts", () => {
    const draft = parseKnowledgePatchDraft(
      `{"section":"Who Pat is","markdown":"","private":true,"reason":"phone number"}`,
    );
    assert.equal(draft.private, true);
    assert.equal(draft.markdown, "");
    assert.equal(draft.reason, "phone number");
  });
});

describe("fallbackKnowledgePatch", () => {
  it("builds a third-person note from the answer", () => {
    const draft = fallbackKnowledgePatch(
      "what is his primary school",
      "Intertots Trilingual School",
    );
    assert.equal(draft.section, "Education and achievements");
    assert.equal(
      draft.markdown,
      "Pat's primary school is Intertots Trilingual School.",
    );
    assert.equal(draft.private, false);
  });
});

describe("buildFallbackFact", () => {
  it("keeps question context in the fact", () => {
    assert.equal(
      buildFallbackFact("what is his primary school", "Intertots Trilingual School"),
      "Pat's primary school is Intertots Trilingual School.",
    );
  });
});

describe("mergeKnowledgePatch", () => {
  const base = `# About Pat

## Who Pat is

Pat is a developer.

## Fun facts

Pat likes building apps.
`;

  it("appends under an existing section", () => {
    const merged = mergeKnowledgePatch(
      base,
      "Fun facts",
      "Pat also likes green tea.",
    );
    assert.match(merged, /## Fun facts\n\nPat likes building apps\.\n\nPat also likes green tea\./);
    assert.match(merged, /## Who Pat is/);
  });

  it("creates a fallback section when missing", () => {
    const merged = mergeKnowledgePatch(
      base,
      "From recent questions",
      "Pat once lived in Chachoengsao.",
    );
    assert.match(
      merged,
      /## From recent questions\n\nPat once lived in Chachoengsao\./,
    );
  });
});
