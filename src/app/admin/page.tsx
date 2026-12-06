"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import type { QuestionOutcome } from "@/lib/chat-analytics";
import type { ContactRequestRow, QuestionEventRow } from "@/lib/supabase";

type Knowledge = {
  id: string;
  title: string;
  body: string;
  updated_at: string;
};

type Tab = "inbox" | "questions" | "knowledge";

const openDev =
  process.env.NODE_ENV === "development" ||
  process.env.NEXT_PUBLIC_DEV_OPEN_ADMIN === "true";

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("inbox");
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(openDev);

  const [title, setTitle] = useState("About Pat");
  const [body, setBody] = useState("");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(
    openDev ? "Loading…" : "Enter the admin password, then load.",
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [requests, setRequests] = useState<ContactRequestRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [visitorAnswer, setVisitorAnswer] = useState("");
  const [section, setSection] = useState("From recent questions");
  const [knowledgePatch, setKnowledgePatch] = useState("");
  const [privateWarning, setPrivateWarning] = useState<string | null>(null);
  const [inboxBusy, setInboxBusy] = useState(false);

  const [questionEvents, setQuestionEvents] = useState<QuestionEventRow[]>([]);
  const [questionsBusy, setQuestionsBusy] = useState(false);

  const selected = requests.find((row) => row.id === selectedId) ?? null;

  const questionSummary: Record<QuestionOutcome, number> = {
    age: 0,
    cached: 0,
    answered: 0,
    unknown: 0,
  };
  for (const event of questionEvents) {
    questionSummary[event.outcome] += 1;
  }

  function withPassword<T extends Record<string, unknown>>(payload: T) {
    return openDev ? payload : { ...payload, password };
  }

  async function loadKnowledge(overridePassword?: string) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/knowledge", {
        headers: openDev
          ? undefined
          : { "x-admin-password": overridePassword ?? password },
      });
      const data = (await response.json()) as {
        knowledge?: Knowledge | null;
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not load knowledge.");
        setStatus(null);
        return false;
      }
      if (data.knowledge) {
        setTitle(data.knowledge.title);
        setBody(data.knowledge.body);
        setUpdatedAt(data.knowledge.updated_at);
        setDirty(false);
        setStatus("Loaded current knowledge from Supabase.");
      } else {
        setTitle("About Pat");
        setBody("");
        setUpdatedAt(null);
        setDirty(false);
        setStatus("No knowledge row yet. Paste text and save to create one.");
      }
      setUnlocked(true);
      return true;
    } catch {
      setError("Could not reach the server.");
      setStatus(null);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function loadInbox(overridePassword?: string) {
    setInboxBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/contact-requests?status=open", {
        headers: openDev
          ? undefined
          : { "x-admin-password": overridePassword ?? password },
      });
      const data = (await response.json()) as {
        requests?: ContactRequestRow[];
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not load inbox.");
        return false;
      }
      const next = data.requests ?? [];
      setRequests(next);
      setUnlocked(true);
      if (selectedId && !next.some((row) => row.id === selectedId)) {
        setSelectedId(null);
        setVisitorAnswer("");
        setKnowledgePatch("");
        setPrivateWarning(null);
      }
      return true;
    } catch {
      setError("Could not reach the server.");
      return false;
    } finally {
      setInboxBusy(false);
    }
  }

  async function loadQuestions(overridePassword?: string) {
    setQuestionsBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/question-events?limit=100", {
        headers: openDev
          ? undefined
          : { "x-admin-password": overridePassword ?? password },
      });
      const data = (await response.json()) as {
        events?: QuestionEventRow[];
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not load questions.");
        return false;
      }
      setQuestionEvents(data.events ?? []);
      setUnlocked(true);
      return true;
    } catch {
      setError("Could not reach the server.");
      return false;
    } finally {
      setQuestionsBusy(false);
    }
  }

  useEffect(() => {
    if (!openDev) return;
    void Promise.all([loadKnowledge(), loadInbox(), loadQuestions()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount in open-dev mode
  }, []);

  async function saveKnowledge(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          withPassword({
            title,
            body,
          }),
        ),
      });
      const data = (await response.json()) as {
        knowledge?: Knowledge;
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not save knowledge.");
        setStatus(null);
        return;
      }
      if (data.knowledge) {
        setTitle(data.knowledge.title);
        setBody(data.knowledge.body);
        setUpdatedAt(data.knowledge.updated_at);
      }
      setDirty(false);
      setStatus(
        "Saved. New typed questions use this text. Cached answers stay until asked again.",
      );
    } catch {
      setError("Could not reach the server.");
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }

  function onUnlockSubmit(event: FormEvent) {
    event.preventDefault();
    void Promise.all([loadKnowledge(), loadInbox(), loadQuestions()]);
  }

  function selectRequest(row: ContactRequestRow) {
    setSelectedId(row.id);
    setVisitorAnswer(row.visitor_answer ?? "");
    setKnowledgePatch(row.knowledge_patch ?? "");
    setSection("From recent questions");
    setPrivateWarning(null);
    setStatus(null);
    setError(null);
  }

  async function dismissSelected() {
    if (!selected) return;
    setInboxBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/contact-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(withPassword({ id: selected.id, action: "dismiss" })),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not dismiss.");
        return;
      }
      setStatus("Dismissed. No email sent, knowledge unchanged.");
      setSelectedId(null);
      setVisitorAnswer("");
      setKnowledgePatch("");
      await loadInbox();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setInboxBusy(false);
    }
  }

  async function draftKnowledge() {
    if (!selected || !visitorAnswer.trim()) {
      setError("Write the visitor-facing answer first, then draft knowledge.");
      return;
    }
    setInboxBusy(true);
    setError(null);
    setPrivateWarning(null);
    try {
      const response = await fetch(
        `/api/admin/contact-requests/${selected.id}/draft`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            withPassword({
              question: selected.question,
              visitorAnswer: visitorAnswer.trim(),
            }),
          ),
        },
      );
      const data = (await response.json()) as {
        draft?: {
          section: string;
          markdown: string;
          private?: boolean;
          reason?: string;
        };
        error?: string;
      };
      if (!response.ok || !data.draft) {
        setError(data.error ?? "Could not draft knowledge.");
        return;
      }
      if (data.draft.private) {
        setPrivateWarning(
          data.draft.reason ??
            "This looks private. Dismiss instead of publishing to knowledge.",
        );
        setKnowledgePatch("");
        setStatus("Draft marked private, email only via skip, or dismiss.");
        return;
      }
      setSection(data.draft.section);
      setKnowledgePatch(data.draft.markdown);
      setStatus("Knowledge draft ready. Edit if needed, then publish.");
    } catch {
      setError("Could not reach the server.");
    } finally {
      setInboxBusy(false);
    }
  }

  async function publishSelected(skipKnowledge = false) {
    if (!selected || !visitorAnswer.trim()) {
      setError("Write the visitor-facing answer before publishing.");
      return;
    }
    if (!skipKnowledge && !knowledgePatch.trim()) {
      setError("Draft or write a knowledge patch first, or publish email-only.");
      return;
    }
    setInboxBusy(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/admin/contact-requests/${selected.id}/publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            withPassword({
              visitorAnswer: visitorAnswer.trim(),
              section,
              knowledgePatch: knowledgePatch.trim(),
              skipKnowledge,
            }),
          ),
        },
      );
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        warning?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not publish.");
        return;
      }
      setStatus(
        skipKnowledge
          ? "Emailed the visitor. Knowledge left unchanged."
          : data.warning ??
              "Published. Visitor emailed and live knowledge updated.",
      );
      setSelectedId(null);
      setVisitorAnswer("");
      setKnowledgePatch("");
      setPrivateWarning(null);
      await Promise.all([loadInbox(), loadKnowledge()]);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setInboxBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
            {openDev ? "Dev · open editor" : "Local demo"}
          </p>
          <h1 className="mt-1 text-3xl font-normal tracking-tight text-ink">
            Admin
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {openDev
              ? "Password skipped in development. Answer inbox questions, then edit knowledge."
              : "Set ADMIN_PASSWORD in .env.local. Do not expose this page publicly until it has real auth."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (tab === "inbox") void loadInbox();
              else if (tab === "questions") void loadQuestions();
              else void loadKnowledge();
            }}
            disabled={loading || inboxBusy || questionsBusy}
            className="min-h-10 rounded-full border border-rule-strong px-4 text-sm font-medium text-ink transition hover:bg-bg-hover disabled:opacity-50"
          >
            Reload
          </button>
          {tab === "knowledge" ? (
            <button
              type="submit"
              form="knowledge-form"
              disabled={loading || body.trim().length === 0}
              className="min-h-10 rounded-full bg-send px-4 text-sm font-medium text-send-ink transition hover:bg-accent-hover disabled:opacity-40"
            >
              {dirty ? "Save changes" : "Save"}
            </button>
          ) : null}
          <Link
            href="/"
            className="min-h-10 rounded-full border border-rule-strong px-4 py-2 text-sm font-medium text-ink transition hover:bg-bg-hover"
          >
            Back to chat
          </Link>
        </div>
      </header>

      {!openDev && !unlocked ? (
        <form
          onSubmit={onUnlockSubmit}
          className="mt-5 flex flex-col gap-3 sm:flex-row"
        >
          <label className="sr-only" htmlFor="admin-password">
            Admin password
          </label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="ADMIN_PASSWORD"
            className="min-h-12 flex-1 rounded-2xl border border-rule-strong bg-bg-panel px-4 text-base text-ink outline-none placeholder:text-ink-muted focus:border-ink-muted"
          />
          <button
            type="submit"
            disabled={loading || inboxBusy}
            className="min-h-12 rounded-full border border-rule-strong px-4 text-sm font-medium text-ink transition hover:bg-bg-hover disabled:opacity-50"
          >
            Load
          </button>
        </form>
      ) : null}

      {unlocked ? (
        <div className="mt-5 flex flex-wrap gap-2 border-b border-rule pb-3">
          <TabButton
            active={tab === "inbox"}
            onClick={() => setTab("inbox")}
            label={`Inbox${requests.length ? ` (${requests.length})` : ""}`}
          />
          <TabButton
            active={tab === "questions"}
            onClick={() => {
              setTab("questions");
              if (questionEvents.length === 0) void loadQuestions();
            }}
            label={`Questions${questionEvents.length ? ` (${questionEvents.length})` : ""}`}
          />
          <TabButton
            active={tab === "knowledge"}
            onClick={() => setTab("knowledge")}
            label="Knowledge"
          />
        </div>
      ) : null}

      {unlocked && tab === "inbox" ? (
        <div className="mt-5 grid min-h-[28rem] flex-1 gap-4 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
          <div className="rounded-2xl border border-rule bg-bg-panel p-3">
            <p className="px-1 text-sm font-medium text-ink">Open questions</p>
            {requests.length === 0 ? (
              <p className="mt-3 px-1 text-sm text-ink-muted">
                Inbox is empty.
              </p>
            ) : (
              <ul className="mt-2 space-y-1">
                {requests.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => selectRequest(row)}
                      className={`w-full rounded-xl px-3 py-2.5 text-left text-sm transition ${
                        selectedId === row.id
                          ? "bg-bg-hover text-ink"
                          : "text-ink-soft hover:bg-bg-hover"
                      }`}
                    >
                      <span className="line-clamp-2">{row.question}</span>
                      <span className="mt-1 block text-[11px] text-ink-muted">
                        {row.visitor_email}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-rule bg-bg-panel p-4">
            {!selected ? (
              <p className="text-sm text-ink-muted">
                Pick a question to answer. AI can draft a knowledge patch from
                your reply before you publish.
              </p>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                    Question
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-base text-ink">
                    {selected.question}
                  </p>
                  <p className="mt-2 text-sm text-ink-muted">
                    Reply to {selected.visitor_email}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="visitor-answer"
                    className="text-sm font-medium text-ink"
                  >
                    Answer to visitor
                  </label>
                  <textarea
                    id="visitor-answer"
                    value={visitorAnswer}
                    onChange={(event) => setVisitorAnswer(event.target.value)}
                    rows={5}
                    className="mt-1.5 w-full resize-y rounded-2xl border border-rule-strong bg-bg px-4 py-3 text-base leading-relaxed text-ink outline-none focus:border-ink-muted"
                    placeholder="Write what they should receive by email (first person as Pat)."
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void draftKnowledge()}
                    disabled={inboxBusy || !visitorAnswer.trim()}
                    className="min-h-10 rounded-full border border-rule-strong px-4 text-sm font-medium text-ink transition hover:bg-bg-hover disabled:opacity-50"
                  >
                    Draft knowledge with AI
                  </button>
                  <button
                    type="button"
                    onClick={() => void dismissSelected()}
                    disabled={inboxBusy}
                    className="min-h-10 rounded-full border border-rule-strong px-4 text-sm font-medium text-ink transition hover:bg-bg-hover disabled:opacity-50"
                  >
                    Dismiss
                  </button>
                </div>

                {privateWarning ? (
                  <p className="text-sm text-danger">{privateWarning}</p>
                ) : null}

                <div>
                  <label
                    htmlFor="knowledge-section"
                    className="text-sm font-medium text-ink"
                  >
                    Knowledge section
                  </label>
                  <input
                    id="knowledge-section"
                    value={section}
                    onChange={(event) => setSection(event.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-rule-strong bg-bg px-4 py-2.5 text-base text-ink outline-none focus:border-ink-muted"
                  />
                </div>

                <div>
                  <label
                    htmlFor="knowledge-patch"
                    className="text-sm font-medium text-ink"
                  >
                    Knowledge patch
                  </label>
                  <textarea
                    id="knowledge-patch"
                    value={knowledgePatch}
                    onChange={(event) => setKnowledgePatch(event.target.value)}
                    rows={4}
                    className="mt-1.5 w-full resize-y rounded-2xl border border-rule-strong bg-bg px-4 py-3 font-mono text-[13px] leading-relaxed text-ink-soft outline-none focus:border-ink-muted"
                    placeholder="Public-safe markdown that will merge into live knowledge."
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void publishSelected(false)}
                    disabled={
                      inboxBusy ||
                      !visitorAnswer.trim() ||
                      !knowledgePatch.trim()
                    }
                    className="min-h-10 rounded-full bg-send px-4 text-sm font-medium text-send-ink transition hover:bg-accent-hover disabled:opacity-40"
                  >
                    Publish + email
                  </button>
                  <button
                    type="button"
                    onClick={() => void publishSelected(true)}
                    disabled={inboxBusy || !visitorAnswer.trim()}
                    className="min-h-10 rounded-full border border-rule-strong px-4 text-sm font-medium text-ink transition hover:bg-bg-hover disabled:opacity-50"
                  >
                    Email only
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {unlocked && tab === "questions" ? (
        <div className="mt-5 flex min-h-[28rem] flex-1 flex-col gap-4">
          <div className="flex flex-wrap gap-2 text-sm text-ink-soft">
            <SummaryPill
              label="Answered"
              value={questionSummary.answered}
            />
            <SummaryPill label="Cached" value={questionSummary.cached} />
            <SummaryPill label="Unknown" value={questionSummary.unknown} />
            <SummaryPill label="Age" value={questionSummary.age} />
          </div>

          <div className="rounded-2xl border border-rule bg-bg-panel p-3">
            <p className="px-1 text-sm font-medium text-ink">
              Recent typed questions
            </p>
            <p className="mt-1 px-1 text-xs text-ink-muted">
              Suggestion chips are not logged. Deeper Cloudflare trends live in
              the chat_questions Analytics Engine dataset.
            </p>
            {questionEvents.length === 0 ? (
              <p className="mt-3 px-1 text-sm text-ink-muted">
                {questionsBusy ? "Loading…" : "No typed questions yet."}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-rule">
                {questionEvents.map((event) => (
                  <li
                    key={event.id}
                    className="flex flex-col gap-1 px-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-wrap text-sm text-ink">
                        {event.question}
                      </p>
                      {event.has_history ? (
                        <p className="mt-1 text-[11px] text-ink-muted">
                          Follow-up in thread
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[11px] text-ink-muted">
                      <OutcomeBadge outcome={event.outcome} />
                      <time dateTime={event.created_at}>
                        {new Date(event.created_at).toLocaleString()}
                      </time>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {unlocked && tab === "knowledge" ? (
        <form
          id="knowledge-form"
          onSubmit={saveKnowledge}
          className="mt-5 flex min-h-0 flex-1 flex-col gap-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="knowledge-title"
                className="text-sm font-medium text-ink"
              >
                Title
              </label>
              <input
                id="knowledge-title"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setDirty(true);
                }}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-rule-strong bg-bg-panel px-4 text-base text-ink outline-none focus:border-ink-muted"
              />
            </div>
            <p className="pb-3 text-xs text-ink-muted sm:text-right">
              {updatedAt
                ? `Updated ${new Date(updatedAt).toLocaleString()}`
                : "Not saved yet"}
              {dirty ? " · unsaved" : ""}
              {" · "}
              {body.length.toLocaleString()} chars
            </p>
          </div>

          <div className="grid min-h-[28rem] flex-1 gap-4 lg:grid-cols-2">
            <div className="flex min-h-0 flex-col">
              <label
                htmlFor="knowledge-body"
                className="mb-1.5 text-sm font-medium text-ink"
              >
                Edit
              </label>
              <textarea
                id="knowledge-body"
                value={body}
                onChange={(event) => {
                  setBody(event.target.value);
                  setDirty(true);
                }}
                spellCheck={false}
                className="min-h-[28rem] flex-1 resize-y rounded-2xl border border-rule-strong bg-bg-panel px-4 py-3 font-mono text-[13px] leading-relaxed text-ink-soft outline-none focus:border-ink-muted lg:min-h-0"
              />
            </div>

            <div className="flex min-h-0 flex-col">
              <p className="mb-1.5 text-sm font-medium text-ink">Preview</p>
              <div className="min-h-[28rem] flex-1 overflow-auto rounded-2xl border border-rule bg-bg-elevated px-4 py-3 lg:min-h-0">
                {body.trim() ? (
                  <KnowledgePreview title={title} body={body} />
                ) : (
                  <p className="text-sm text-ink-muted">
                    Knowledge text will show here as you type.
                  </p>
                )}
              </div>
            </div>
          </div>
        </form>
      ) : null}

      {status ? <p className="mt-4 text-sm text-ink-soft">{status}</p> : null}
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-10 rounded-full px-4 text-sm font-medium transition ${
        active
          ? "bg-send text-send-ink"
          : "border border-rule-strong text-ink hover:bg-bg-hover"
      }`}
    >
      {label}
    </button>
  );
}

function SummaryPill({ label, value }: { label: string; value: number }) {
  return (
    <span className="rounded-full border border-rule px-3 py-1.5">
      <span className="text-ink-muted">{label}</span>{" "}
      <span className="font-medium text-ink">{value}</span>
    </span>
  );
}

function OutcomeBadge({ outcome }: { outcome: QuestionOutcome }) {
  const label =
    outcome === "age"
      ? "Age"
      : outcome === "cached"
        ? "Cached"
        : outcome === "answered"
          ? "Answered"
          : "Unknown";
  return (
    <span className="rounded-full border border-rule-strong px-2 py-0.5 font-medium text-ink">
      {label}
    </span>
  );
}

function KnowledgePreview({ title, body }: { title: string; body: string }) {
  const blocks = body.split(/\n{2,}/);

  return (
    <article className="space-y-3 text-sm leading-relaxed text-ink-soft">
      <h2 className="text-xl font-medium tracking-tight text-ink">{title}</h2>
      {blocks.map((block, index) => {
        const lines = block.split("\n");
        const isHeading = lines[0]?.startsWith("#");
        if (isHeading) {
          const level = Math.min(lines[0].match(/^#+/)?.[0].length ?? 1, 3);
          const text = lines[0].replace(/^#+\s*/, "");
          const rest = lines.slice(1).join("\n").trim();
          const HeadingTag = (
            level === 1 ? "h3" : level === 2 ? "h4" : "h5"
          ) as "h3" | "h4" | "h5";
          return (
            <div key={index} className="space-y-2">
              <HeadingTag className="font-medium text-ink">{text}</HeadingTag>
              {rest ? (
                <p className="whitespace-pre-wrap text-ink-muted">{rest}</p>
              ) : null}
            </div>
          );
        }
        return (
          <p key={index} className="whitespace-pre-wrap">
            {block}
          </p>
        );
      })}
    </article>
  );
}
