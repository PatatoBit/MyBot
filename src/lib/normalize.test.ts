import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isUnknownToken, normalizeQuestion } from "./normalize";

describe("normalizeQuestion", () => {
  it("lowercases, trims, and collapses whitespace", () => {
    assert.equal(normalizeQuestion("  Who   is   PAT?  "), "who is pat");
  });

  it("strips trailing punctuation", () => {
    assert.equal(normalizeQuestion("What is WayAuto???"), "what is wayauto");
    assert.equal(normalizeQuestion("How can I contact Pat!"), "how can i contact pat");
    assert.equal(normalizeQuestion("Tell me about Pat."), "tell me about pat");
  });

  it("keeps punctuation in the middle of the question", () => {
    assert.equal(
      normalizeQuestion("What's Pat's main project?"),
      "what's pat's main project",
    );
  });

  it("returns an empty string for blank input", () => {
    assert.equal(normalizeQuestion("   "), "");
  });
});

describe("isUnknownToken", () => {
  it("accepts the exact token, with optional trailing period", () => {
    assert.equal(isUnknownToken("UNKNOWN"), true);
    assert.equal(isUnknownToken(" unknown. "), true);
    assert.equal(isUnknownToken("I don't know"), false);
  });
});
