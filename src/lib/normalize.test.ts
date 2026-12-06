import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { askPatBlurb } from "@/content/contact";
import {
  encodeCachedAnswer,
  isUnknownReply,
  isUnknownToken,
  normalizeQuestion,
  parseAssistantReply,
} from "./normalize";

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

describe("isUnknownReply", () => {
  it("treats the Ask Pat UI blurb as unknown", () => {
    assert.equal(isUnknownReply(askPatBlurb), true);
    assert.equal(isUnknownReply(`  ${askPatBlurb}  `), true);
    assert.equal(isUnknownReply("I don't know that."), false);
  });
});

describe("parseAssistantReply", () => {
  it("returns unknown for the UNKNOWN token", () => {
    assert.deepEqual(parseAssistantReply("UNKNOWN"), { type: "unknown" });
    assert.deepEqual(parseAssistantReply("UNKNOWN\nCARD:contacts"), {
      type: "unknown",
    });
  });

  it("returns unknown when the model echoes the Ask Pat blurb", () => {
    assert.deepEqual(parseAssistantReply(askPatBlurb), { type: "unknown" });
  });

  it("strips a trailing CARD line when the id is allowed", () => {
    assert.deepEqual(
      parseAssistantReply("You can email Pat.\nCARD:contacts"),
      {
        type: "answer",
        answer: "You can email Pat.",
        card: "contacts",
      },
    );
    assert.deepEqual(
      parseAssistantReply("I was born on 30 March 2008.\nCARD:age"),
      {
        type: "answer",
        answer: "I was born on 30 March 2008.",
        card: "age",
      },
    );
  });

  it("strips an inline trailing CARD marker on the same line", () => {
    assert.deepEqual(
      parseAssistantReply("I was born on 30 March 2008. CARD:age"),
      {
        type: "answer",
        answer: "I was born on 30 March 2008.",
        card: "age",
      },
    );
  });

  it("drops invented card ids but keeps the answer", () => {
    assert.deepEqual(
      parseAssistantReply("Here is a thing.\nCARD:not-real"),
      {
        type: "answer",
        answer: "Here is a thing.",
      },
    );
  });

  it("leaves plain answers unchanged", () => {
    assert.deepEqual(parseAssistantReply("Pat builds WayAuto."), {
      type: "answer",
      answer: "Pat builds WayAuto.",
    });
  });
});

describe("encodeCachedAnswer", () => {
  it("round-trips card through cache storage", () => {
    const stored = encodeCachedAnswer("Reach Pat below.", "contacts");
    assert.equal(stored, "Reach Pat below.\nCARD:contacts");
    assert.deepEqual(parseAssistantReply(stored), {
      type: "answer",
      answer: "Reach Pat below.",
      card: "contacts",
    });
  });
});
