"use client";

import { FormEvent, useEffect, useState } from "react";
import { LinkCitations } from "../LinkCitations";

const EMAIL_STORAGE_KEY = "ask-pat-email";

type AskPatCardProps = {
  initialQuestion: string;
};

export function AskPatCard({ initialQuestion }: AskPatCardProps) {
  const [question, setQuestion] = useState(initialQuestion);
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(EMAIL_STORAGE_KEY);
    if (stored) setEmail(stored);
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (status === "sending" || status === "sent") return;

    const trimmedQuestion = question.trim();
    const trimmedEmail = email.trim();
    if (!trimmedQuestion || !trimmedEmail) {
      setError("Add your question and an email so Pat can reply.");
      setStatus("error");
      return;
    }

    setStatus("sending");
    setError(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmedQuestion,
          email: trimmedEmail,
          website: honeypot,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        warning?: string;
      };

      if (!response.ok || data.error) {
        setError(data.error ?? "Could not send your note. Try again.");
        setStatus("error");
        return;
      }

      window.localStorage.setItem(EMAIL_STORAGE_KEY, trimmedEmail);
      setStatus("sent");
    } catch {
      setError("Could not reach the server. Try again in a moment.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="mt-3 rounded-2xl border border-rule bg-bg-panel px-3.5 py-3 sm:px-4">
        <p className="text-sm leading-relaxed text-ink-soft">
          Sent. I&apos;ll email you back when I have an answer.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <form
        onSubmit={onSubmit}
        className="relative rounded-2xl border border-rule bg-bg-panel px-3.5 py-3 sm:px-4 sm:py-3.5"
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
          Ask Pat directly
        </p>
        <label
          htmlFor="ask-pat-question"
          className="mt-3 block text-sm font-medium text-ink"
        >
          Your question
        </label>
        <textarea
          id="ask-pat-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={3}
          className="mt-1.5 w-full resize-y rounded-xl border border-rule-strong bg-bg px-3 py-2 text-base leading-relaxed text-ink outline-none placeholder:text-ink-muted focus:border-ink-muted"
          placeholder="What did you want to know?"
        />
        <label
          htmlFor="ask-pat-email"
          className="mt-3 block text-sm font-medium text-ink"
        >
          Email for reply
        </label>
        <input
          id="ask-pat-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-1.5 w-full rounded-xl border border-rule-strong bg-bg px-3 py-2.5 text-base text-ink outline-none placeholder:text-ink-muted focus:border-ink-muted"
          placeholder="you@example.com"
        />
        <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
          <label htmlFor="ask-pat-website">Website</label>
          <input
            id="ask-pat-website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={status === "sending"}
          className="pressable mt-3 min-h-11 w-full rounded-full bg-send px-4 text-sm font-medium text-send-ink transition hover:bg-accent-hover disabled:opacity-50 sm:min-h-10 sm:w-auto"
        >
          {status === "sending" ? "Sending…" : "Send to Pat"}
        </button>
        {error ? (
          <p className="mt-2 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
      </form>
      <div className="mt-3">
        <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
          Or reach me here
        </p>
        <LinkCitations />
      </div>
    </div>
  );
}
