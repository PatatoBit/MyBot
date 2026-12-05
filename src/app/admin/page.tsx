"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type Knowledge = {
  id: string;
  title: string;
  body: string;
  updated_at: string;
};

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [title, setTitle] = useState("About Pat");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<string | null>(
    "This editor is for a local demo only. It needs real auth before any public deploy.",
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadKnowledge(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/knowledge", {
        headers: { "x-admin-password": password },
      });
      const data = (await response.json()) as {
        knowledge?: Knowledge | null;
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not load knowledge.");
        return;
      }
      if (data.knowledge) {
        setTitle(data.knowledge.title);
        setBody(data.knowledge.body);
        setStatus("Loaded the current knowledge text.");
      } else {
        setStatus("No knowledge row yet. Paste text and save to create one.");
      }
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }

  async function saveKnowledge(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, title, body }),
      });
      const data = (await response.json()) as {
        knowledge?: Knowledge;
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not save knowledge.");
        return;
      }
      if (data.knowledge) {
        setTitle(data.knowledge.title);
        setBody(data.knowledge.body);
      }
      setStatus("Saved. New typed questions will use this text. Cached answers stay until they are asked again as new questions.");
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto min-h-[100dvh] w-full max-w-3xl px-4 py-8 sm:px-6">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
        Local demo
      </p>
      <h1 className="mt-1 font-[family-name:var(--font-newsreader)] text-3xl text-ink">
        Edit knowledge
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
        Use this page only on your machine. Set ADMIN_PASSWORD in .env.local,
        load the current text, then save changes. Do not put this behind the
        public internet until it has real authentication.
      </p>

      <form onSubmit={loadKnowledge} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="admin-password">
          Admin password
        </label>
        <input
          id="admin-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="ADMIN_PASSWORD"
          className="min-h-12 flex-1 rounded-2xl border border-rule bg-card px-4 text-base outline-none ring-accent/30 focus:border-accent focus:ring-2"
        />
        <button
          type="submit"
          disabled={loading}
          className="min-h-12 rounded-2xl border border-rule bg-card px-4 text-sm font-medium hover:border-accent disabled:opacity-50"
        >
          Load
        </button>
      </form>

      <form onSubmit={saveKnowledge} className="mt-6 flex flex-col gap-3">
        <label htmlFor="knowledge-title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="knowledge-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="min-h-12 rounded-2xl border border-rule bg-card px-4 text-base outline-none ring-accent/30 focus:border-accent focus:ring-2"
        />
        <label htmlFor="knowledge-body" className="text-sm font-medium">
          Knowledge text
        </label>
        <textarea
          id="knowledge-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={22}
          className="rounded-2xl border border-rule bg-card px-4 py-3 font-[family-name:var(--font-geist-sans)] text-sm leading-relaxed outline-none ring-accent/30 focus:border-accent focus:ring-2"
        />
        <button
          type="submit"
          disabled={loading || body.trim().length === 0}
          className="min-h-12 self-start rounded-2xl bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
        >
          Save
        </button>
      </form>

      {status ? <p className="mt-4 text-sm text-ink-soft">{status}</p> : null}
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}

      <p className="mt-8 text-sm">
        <Link href="/" className="text-accent underline-offset-2 hover:underline">
          Back to the chat
        </Link>
      </p>
    </div>
  );
}
