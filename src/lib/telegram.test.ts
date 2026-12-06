import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findRequestByShortId, shortRequestId } from "./contact-ids";
import type { ContactRequestRow } from "./supabase";
import {
  parseCommand,
  parseRequestIdFromNotifyText,
} from "./telegram";

describe("parseCommand", () => {
  it("parses bare and arg forms", () => {
    assert.deepEqual(parseCommand("/publish"), {
      command: "publish",
      args: "",
    });
    assert.deepEqual(parseCommand("/answer abc123 hello there"), {
      command: "answer",
      args: "abc123 hello there",
    });
    assert.deepEqual(parseCommand("/help@MyBot"), {
      command: "help",
      args: "",
    });
  });

  it("returns null for plain text", () => {
    assert.equal(parseCommand("just an answer"), null);
  });
});

describe("parseRequestIdFromNotifyText", () => {
  it("reads Id lines from notify messages", () => {
    const text = [
      "New Ask Pat question",
      "",
      "Id: a1b2c3d4",
      "From: someone@example.com",
    ].join("\n");
    assert.equal(parseRequestIdFromNotifyText(text), "a1b2c3d4");
  });
});

describe("shortRequestId / findRequestByShortId", () => {
  const rows: ContactRequestRow[] = [
    {
      id: "160a2631-5bf7-46f3-bf3f-ae406d48befa",
      question: "q",
      visitor_email: "a@b.c",
      status: "open",
      visitor_answer: null,
      knowledge_patch: null,
      created_at: "",
      answered_at: null,
      telegram_chat_id: null,
      pending_visitor_answer: null,
      pending_section: null,
      pending_knowledge_patch: null,
      pending_private: false,
    },
  ];

  it("matches unique prefixes", () => {
    const short = shortRequestId(rows[0].id);
    assert.equal(short, "160a2631");
    assert.equal(findRequestByShortId(rows, "160a2631")?.id, rows[0].id);
  });
});
