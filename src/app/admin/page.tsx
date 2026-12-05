"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type Knowledge = {
  id: string;
  title: string;
  body: string;
  updated_at: string;
};

const openDev =
  process.env.NODE_ENV === "development" ||
  process.env.NEXT_PUBLIC_DEV_OPEN_ADMIN === "true";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [title, setTitle] = useState("About Pat");
  const [body, setBody] = useState("");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(
    openDev ? "Loading knowledge…" : "Enter the admin password, then load.",
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dirty, setDirty] = useState(false);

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
        return;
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
    } catch {
      setError("Could not reach the server.");
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!openDev) return;
    void loadKnowledge();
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
        body: JSON.stringify({
          ...(openDev ? {} : { password }),
          title,
          body,
        }),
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

  function onLoadSubmit(event: FormEvent) {
    event.preventDefault();
    void loadKnowledge();
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
            {openDev ? "Dev · open editor" : "Local demo"}
          </p>
          <h1 className="mt-1 text-3xl font-normal tracking-tight text-ink">
            Knowledge
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {openDev
              ? "Password skipped in development. Edit the text the bot answers from, preview on the right, then save."
              : "Set ADMIN_PASSWORD in .env.local. Do not expose this page publicly until it has real auth."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadKnowledge()}
            disabled={loading}
            className="min-h-10 rounded-full border border-rule-strong px-4 text-sm font-medium text-ink transition hover:bg-bg-hover disabled:opacity-50"
          >
            Reload
          </button>
          <button
            type="submit"
            form="knowledge-form"
            disabled={loading || body.trim().length === 0}
            className="min-h-10 rounded-full bg-send px-4 text-sm font-medium text-send-ink transition hover:bg-accent-hover disabled:opacity-40"
          >
            {dirty ? "Save changes" : "Save"}
          </button>
          <Link
            href="/"
            className="min-h-10 rounded-full border border-rule-strong px-4 py-2 text-sm font-medium text-ink transition hover:bg-bg-hover"
          >
            Back to chat
          </Link>
        </div>
      </header>

      {!openDev ? (
        <form
          onSubmit={onLoadSubmit}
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
            disabled={loading}
            className="min-h-12 rounded-full border border-rule-strong px-4 text-sm font-medium text-ink transition hover:bg-bg-hover disabled:opacity-50"
          >
            Load
          </button>
        </form>
      ) : null}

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

      {status ? <p className="mt-4 text-sm text-ink-soft">{status}</p> : null}
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
    </div>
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
