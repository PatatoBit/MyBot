import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isSafeHref, parseInlineMarkdown } from "./inline-markdown";

describe("isSafeHref", () => {
  it("allows http, https, and mailto", () => {
    assert.equal(isSafeHref("https://example.com"), true);
    assert.equal(isSafeHref("http://example.com"), true);
    assert.equal(isSafeHref("mailto:pathonscript@gmail.com"), true);
  });

  it("rejects unsafe schemes", () => {
    assert.equal(isSafeHref("javascript:alert(1)"), false);
    assert.equal(isSafeHref("data:text/html,hi"), false);
    assert.equal(isSafeHref("/relative"), false);
  });
});

describe("parseInlineMarkdown", () => {
  it("parses mailto and https links", () => {
    const nodes = parseInlineMarkdown(
      "Email [pathonscript@gmail.com](mailto:pathonscript@gmail.com) or [site](https://example.com).",
    );
    assert.deepEqual(nodes, [
      { type: "text", value: "Email " },
      {
        type: "link",
        href: "mailto:pathonscript@gmail.com",
        children: [{ type: "text", value: "pathonscript@gmail.com" }],
      },
      { type: "text", value: " or " },
      {
        type: "link",
        href: "https://example.com",
        children: [{ type: "text", value: "site" }],
      },
      { type: "text", value: "." },
    ]);
  });

  it("parses bold, italic, and code", () => {
    const nodes = parseInlineMarkdown("Say **hi** and *bye* plus `code`.");
    assert.deepEqual(nodes, [
      { type: "text", value: "Say " },
      { type: "bold", children: [{ type: "text", value: "hi" }] },
      { type: "text", value: " and " },
      { type: "italic", children: [{ type: "text", value: "bye" }] },
      { type: "text", value: " plus " },
      { type: "code", value: "code" },
      { type: "text", value: "." },
    ]);
  });

  it("leaves unsafe link markdown as plain text", () => {
    const nodes = parseInlineMarkdown("[x](javascript:alert(1))");
    assert.deepEqual(nodes, [
      { type: "text", value: "[x](javascript:alert(1))" },
    ]);
  });

  it("does not interpret raw HTML", () => {
    const nodes = parseInlineMarkdown('<script>alert("x")</script> **ok**');
    assert.deepEqual(nodes, [
      { type: "text", value: '<script>alert("x")</script> ' },
      { type: "bold", children: [{ type: "text", value: "ok" }] },
    ]);
  });
});
