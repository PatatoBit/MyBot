import { NextResponse } from "next/server";
import {
  dismissContactRequest,
  publishContactRequest,
} from "@/lib/contact-actions";
import { findRequestByShortId, shortRequestId } from "@/lib/contact-ids";
import {
  getLlmConfig,
  getSupabaseConfig,
  getTelegramConfig,
} from "@/lib/env";
import { draftKnowledgePatch, FALLBACK_SECTION } from "@/lib/knowledge-patch";
import {
  createServerClient,
  getKnowledge,
  listContactRequests,
  setContactRequestDraft,
  type ContactRequestRow,
} from "@/lib/supabase";
import {
  parseCommand,
  parseRequestIdFromNotifyText,
  sendTelegramMessage,
  verifyTelegramWebhook,
  type TelegramMessage,
  type TelegramUpdate,
} from "@/lib/telegram";

export async function POST(request: Request) {
  const telegram = getTelegramConfig();
  if (!telegram.ok) {
    return NextResponse.json({ error: telegram.error }, { status: 503 });
  }

  if (!verifyTelegramWebhook(request, telegram.config.webhookSecret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  const message = update.message;
  if (!message?.text || !message.chat) {
    return NextResponse.json({ ok: true });
  }

  const chatId = String(message.chat.id);
  const text = message.text.trim();
  if (!text) return NextResponse.json({ ok: true });

  // Setup helper: anyone can /start to learn their chat id (no visitor data).
  const command = parseCommand(text);
  if (command?.command === "start") {
    await sendTelegramMessage(
      telegram.config,
      chatId,
      [
        "Ask Pat Telegram bot.",
        "",
        `Your chat id: ${chatId}`,
        chatId === telegram.config.allowedChatId
          ? "This chat is authorized."
          : "Set TELEGRAM_ALLOWED_CHAT_ID to that value to authorize this chat.",
      ].join("\n"),
    );
    return NextResponse.json({ ok: true });
  }

  if (chatId !== telegram.config.allowedChatId) {
    return NextResponse.json({ ok: true });
  }

  try {
    await handleAuthorizedMessage(telegram.config, message, text, command);
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : "Something went wrong.";
    await sendTelegramMessage(telegram.config, chatId, `Error: ${detail}`);
  }

  return NextResponse.json({ ok: true });
}

async function handleAuthorizedMessage(
  telegram: {
    botToken: string;
    webhookSecret: string;
    allowedChatId: string;
  },
  message: TelegramMessage,
  text: string,
  command: { command: string; args: string } | null,
) {
  const chatId = String(message.chat.id);
  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    await sendTelegramMessage(telegram, chatId, supabaseConfig.error);
    return;
  }

  const supabase = createServerClient(supabaseConfig.config);
  const ownerId = supabaseConfig.config.ownerId;

  const open = await listContactRequests(supabase, ownerId, "open");
  if (open.error) {
    await sendTelegramMessage(
      telegram,
      chatId,
      "Could not load open questions.",
    );
    return;
  }
  const openRows = open.data ?? [];

  if (command) {
    switch (command.command) {
      case "help":
        await sendTelegramMessage(
          telegram,
          chatId,
          [
            "Commands:",
            "/answer <id>, claim a question (then send your reply)",
            "/answer <id> <text>, claim and answer in one message",
            "/publish, email visitor + merge AI knowledge draft",
            "/email, email visitor only",
            "/dismiss, close without email",
            "/edit, rewrite the pending answer",
            "/status, show pending draft",
            "",
            "Or reply to a notify message with your answer.",
          ].join("\n"),
        );
        return;
      case "status": {
        const pending = findPendingForChat(openRows, chatId);
        if (!pending) {
          await sendTelegramMessage(telegram, chatId, "No pending draft.");
          return;
        }
        await sendTelegramMessage(
          telegram,
          chatId,
          formatPendingStatus(pending),
        );
        return;
      }
      case "answer": {
        const parts = command.args.split(/\s+/);
        const shortId = parts[0] ?? "";
        const inlineAnswer = command.args.slice(shortId.length).trim();
        const row = findRequestByShortId(openRows, shortId);
        if (!row) {
          await sendTelegramMessage(
            telegram,
            chatId,
            "Could not find an open question with that id.",
          );
          return;
        }
        if (inlineAnswer) {
          await draftAndStore(
            telegram,
            chatId,
            ownerId,
            supabase,
            row,
            inlineAnswer,
          );
          return;
        }
        await setContactRequestDraft(supabase, ownerId, row.id, {
          chatId,
          visitorAnswer: "",
          section: FALLBACK_SECTION,
          knowledgePatch: "",
          isPrivate: false,
        });
        await sendTelegramMessage(
          telegram,
          chatId,
          `Claimed ${shortRequestId(row.id)}. Send your visitor-facing answer next.`,
        );
        return;
      }
      case "edit": {
        const pending = findPendingForChat(openRows, chatId);
        if (!pending) {
          await sendTelegramMessage(
            telegram,
            chatId,
            "Nothing to edit. Claim a question with /answer <id> first.",
          );
          return;
        }
        await setContactRequestDraft(supabase, ownerId, pending.id, {
          chatId,
          visitorAnswer: "",
          section: FALLBACK_SECTION,
          knowledgePatch: "",
          isPrivate: false,
        });
        await sendTelegramMessage(
          telegram,
          chatId,
          `Send a new answer for ${shortRequestId(pending.id)}.`,
        );
        return;
      }
      case "publish": {
        const pending = findPendingWithAnswer(openRows, chatId);
        if (!pending) {
          await sendTelegramMessage(
            telegram,
            chatId,
            "No pending answer to publish. Reply to a question first.",
          );
          return;
        }
        if (pending.pending_private) {
          await sendTelegramMessage(
            telegram,
            chatId,
            "Draft looks private. Use /email (no knowledge) or /dismiss.",
          );
          return;
        }
        if (!pending.pending_knowledge_patch?.trim()) {
          await sendTelegramMessage(
            telegram,
            chatId,
            "No knowledge patch yet. Use /email or re-send the answer.",
          );
          return;
        }
        const section = pending.pending_section ?? FALLBACK_SECTION;
        const knowledgePatch = pending.pending_knowledge_patch;
        const result = await publishContactRequest({
          id: pending.id,
          visitorAnswer: pending.pending_visitor_answer ?? "",
          section,
          knowledgePatch,
          skipKnowledge: false,
        });
        await sendTelegramMessage(
          telegram,
          chatId,
          result.ok
            ? [
                result.warning ??
                  "Published. Visitor emailed and knowledge updated.",
                "",
                `Updated section: ${section}`,
                "",
                knowledgePatch.trim(),
              ].join("\n")
            : `Publish failed: ${result.error}`,
        );
        return;
      }
      case "email": {
        const pending = findPendingWithAnswer(openRows, chatId);
        if (!pending) {
          await sendTelegramMessage(
            telegram,
            chatId,
            "No pending answer. Reply to a question first.",
          );
          return;
        }
        const result = await publishContactRequest({
          id: pending.id,
          visitorAnswer: pending.pending_visitor_answer ?? "",
          skipKnowledge: true,
        });
        await sendTelegramMessage(
          telegram,
          chatId,
          result.ok
            ? result.warning ?? "Emailed the visitor. Knowledge unchanged."
            : `Email failed: ${result.error}`,
        );
        return;
      }
      case "dismiss": {
        const pending =
          findPendingForChat(openRows, chatId) ??
          findRequestByShortId(openRows, command.args);
        if (!pending) {
          await sendTelegramMessage(
            telegram,
            chatId,
            "Nothing to dismiss. Use /dismiss <id> or claim a question first.",
          );
          return;
        }
        const result = await dismissContactRequest(pending.id);
        await sendTelegramMessage(
          telegram,
          chatId,
          result.ok
            ? `Dismissed ${shortRequestId(pending.id)}.`
            : `Dismiss failed: ${result.error}`,
        );
        return;
      }
      default:
        await sendTelegramMessage(
          telegram,
          chatId,
          "Unknown command. Try /help.",
        );
        return;
    }
  }

  // Plain text: reply-to notify, or answer for a claimed request.
  const replyShortId = parseRequestIdFromNotifyText(
    message.reply_to_message?.text,
  );
  let target: ContactRequestRow | null = null;
  if (replyShortId) {
    target = findRequestByShortId(openRows, replyShortId);
  }
  if (!target) {
    target = findAwaitingAnswer(openRows, chatId);
  }
  if (!target) {
    await sendTelegramMessage(
      telegram,
      chatId,
      "Reply to a notify message, or /answer <id> first. /help for commands.",
    );
    return;
  }

  await draftAndStore(telegram, chatId, ownerId, supabase, target, text);
}

async function draftAndStore(
  telegram: {
    botToken: string;
    webhookSecret: string;
    allowedChatId: string;
  },
  chatId: string,
  ownerId: string,
  supabase: ReturnType<typeof createServerClient>,
  row: ContactRequestRow,
  visitorAnswer: string,
) {
  const llm = getLlmConfig();
  if (!llm.ok) {
    await sendTelegramMessage(telegram, chatId, llm.error);
    return;
  }

  const knowledgeResult = await getKnowledge(supabase, ownerId);
  if (knowledgeResult.error || !knowledgeResult.data?.[0]) {
    await sendTelegramMessage(
      telegram,
      chatId,
      "Could not load knowledge for drafting.",
    );
    return;
  }

  const knowledgeText = knowledgeResult.data
    .map((item) => `# ${item.title}\n\n${item.body}`)
    .join("\n\n")
    .trim();

  await sendTelegramMessage(telegram, chatId, "Drafting knowledge patch…");

  let draft;
  try {
    draft = await draftKnowledgePatch(
      llm.config,
      knowledgeText,
      row.question,
      visitorAnswer,
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Draft failed.";
    await setContactRequestDraft(supabase, ownerId, row.id, {
      chatId,
      visitorAnswer,
      section: FALLBACK_SECTION,
      knowledgePatch: "",
      isPrivate: false,
    });
    await sendTelegramMessage(
      telegram,
      chatId,
      [
        `Saved your answer for ${shortRequestId(row.id)}, but AI draft failed: ${message}`,
        "",
        "You can still /email or /dismiss. Try sending the answer again to re-draft.",
      ].join("\n"),
    );
    return;
  }

  await setContactRequestDraft(supabase, ownerId, row.id, {
    chatId,
    visitorAnswer,
    section: draft.section,
    knowledgePatch: draft.markdown,
    isPrivate: Boolean(draft.private),
  });

  if (draft.private) {
    await sendTelegramMessage(
      telegram,
      chatId,
      [
        `Answer saved for ${shortRequestId(row.id)}.`,
        "",
        `AI marked this private${draft.reason ? `: ${draft.reason}` : "."}`,
        "Use /email (visitor only) or /dismiss. /publish is blocked.",
      ].join("\n"),
    );
    return;
  }

  await sendTelegramMessage(
    telegram,
    chatId,
    [
      `Draft ready for ${shortRequestId(row.id)}.`,
      "",
      `Section: ${draft.section}`,
      "",
      draft.markdown,
      "",
      "/publish, email + knowledge",
      "/email, email only",
      "/dismiss, drop it",
      "/edit, rewrite answer",
    ].join("\n"),
  );
}

function findPendingForChat(
  rows: ContactRequestRow[],
  chatId: string,
): ContactRequestRow | null {
  return (
    rows.find((row) => row.telegram_chat_id === chatId) ??
    null
  );
}

function findPendingWithAnswer(
  rows: ContactRequestRow[],
  chatId: string,
): ContactRequestRow | null {
  return (
    rows.find(
      (row) =>
        row.telegram_chat_id === chatId &&
        Boolean(row.pending_visitor_answer?.trim()),
    ) ?? null
  );
}

function findAwaitingAnswer(
  rows: ContactRequestRow[],
  chatId: string,
): ContactRequestRow | null {
  return (
    rows.find(
      (row) =>
        row.telegram_chat_id === chatId &&
        !row.pending_visitor_answer?.trim(),
    ) ?? null
  );
}

function formatPendingStatus(row: ContactRequestRow): string {
  const hasAnswer = Boolean(row.pending_visitor_answer?.trim());
  return [
    `Pending ${shortRequestId(row.id)}`,
    `From: ${row.visitor_email}`,
    "",
    "Question:",
    row.question,
    "",
    hasAnswer
      ? `Answer:\n${row.pending_visitor_answer}`
      : "Answer: (waiting for your reply)",
    "",
    row.pending_private
      ? "Knowledge: private, /email or /dismiss only"
      : row.pending_knowledge_patch
        ? `Section: ${row.pending_section ?? FALLBACK_SECTION}\n${row.pending_knowledge_patch}`
        : "Knowledge: (none yet)",
  ].join("\n");
}
