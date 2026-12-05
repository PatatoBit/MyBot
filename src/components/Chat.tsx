"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { suggestionChips } from "@/content/chips";
import { contactBlurb } from "@/content/contact";
import { siteName, siteTagline, welcomeMessage } from "@/content/site";
import { ContactCard } from "./ContactCard";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  unknown?: boolean;
  cached?: boolean;
  error?: boolean;
};

type ChatResponse = {
  answer?: string;
  cached?: boolean;
  unknown?: boolean;
  error?: string;
};

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return String(Date.now()) + Math.random().toString(16).slice(2);
}

export function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", role: "assistant", text: welcomeMessage },
  ]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [usedChipIds, setUsedChipIds] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);

  function appendPair(question: string, reply: ChatMessage) {
    setMessages((current) => [
      ...current,
      { id: newId(), role: "user", text: question },
      reply,
    ]);
  }

  function handleChip(chipId: string) {
    const chip = suggestionChips.find((item) => item.id === chipId);
    if (!chip || pending) return;

    setUsedChipIds((current) =>
      current.includes(chip.id) ? current : [...current, chip.id],
    );
    appendPair(chip.question, {
      id: newId(),
      role: "assistant",
      text: chip.answer,
      unknown: Boolean(chip.showContact),
    });
  }

  async function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed || pending) return;

    const userMessage: ChatMessage = {
      id: newId(),
      role: "user",
      text: trimmed,
    };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setPending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });

      let data: ChatResponse = {};
      try {
        data = (await response.json()) as ChatResponse;
      } catch {
        data = { error: "The chat could not read the server reply." };
      }

      if (data.unknown) {
        setMessages((current) => [
          ...current,
          {
            id: newId(),
            role: "assistant",
            text: contactBlurb,
            unknown: true,
          },
        ]);
        return;
      }

      if (!response.ok || data.error || !data.answer) {
        setMessages((current) => [
          ...current,
          {
            id: newId(),
            role: "assistant",
            text: data.error ?? "Something went wrong while answering. Please try again.",
            error: true,
          },
        ]);
        return;
      }

      setMessages((current) => [
        ...current,
        {
          id: newId(),
          role: "assistant",
          text: data.answer ?? "",
          cached: data.cached,
        },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: newId(),
          role: "assistant",
          text: "Could not reach the chat server. Check that the app is running, then try again.",
          error: true,
        },
      ]);
    } finally {
      setPending(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(input);
  }

  const remainingChips = suggestionChips.filter(
    (chip) => !usedChipIds.includes(chip.id),
  );

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl flex-col px-4 sm:px-6">
      <header className="sticky top-0 z-10 -mx-4 border-b border-rule/80 bg-paper/85 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 backdrop-blur-md sm:-mx-6 sm:px-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
          Ask about
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-newsreader)] text-3xl leading-tight text-ink sm:text-4xl">
          {siteName}
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
          {siteTagline}
        </p>
      </header>

      <main className="flex-1 py-5">
        <div className="flex flex-col gap-4" aria-live="polite">
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {pending ? (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-tl-md border border-rule bg-card px-4 py-3 text-sm text-ink-soft shadow-[0_1px_0_rgba(28,25,20,0.04)]">
                Thinking
                <span className="ml-1 inline-flex gap-0.5">
                  <span className="animate-pulse">.</span>
                  <span className="animate-pulse [animation-delay:150ms]">.</span>
                  <span className="animate-pulse [animation-delay:300ms]">.</span>
                </span>
              </div>
            </div>
          ) : null}

          {remainingChips.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {remainingChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => handleChip(chip.id)}
                  disabled={pending}
                  className="rounded-full border border-rule bg-card px-3.5 py-2 text-left text-sm text-ink transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {chip.question}
                </button>
              ))}
            </div>
          ) : null}

          <div ref={endRef} />
        </div>
      </main>

      <form
        onSubmit={onSubmit}
        className="sticky bottom-0 -mx-4 border-t border-rule/80 bg-paper/90 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:-mx-6 sm:px-6"
      >
        <label htmlFor="question" className="sr-only">
          Ask a question about Pat
        </label>
        <div className="flex items-end gap-2">
          <input
            id="question"
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask something about Pat"
            autoComplete="off"
            disabled={pending}
            className="min-h-12 w-full rounded-2xl border border-rule bg-card px-4 py-3 text-base text-ink outline-none ring-accent/30 transition placeholder:text-ink-soft/70 focus:border-accent focus:ring-2 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={pending || input.trim().length === 0}
            className="min-h-12 shrink-0 rounded-2xl bg-accent px-4 text-sm font-medium text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-ink px-4 py-3 text-sm leading-relaxed text-paper sm:text-[15px]">
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div
        className={`max-w-[90%] rounded-2xl rounded-tl-md border px-4 py-3 text-sm leading-relaxed sm:text-[15px] ${
          message.error
            ? "border-danger/20 bg-danger-soft text-danger"
            : "border-rule bg-card text-ink shadow-[0_1px_0_rgba(28,25,20,0.04)]"
        }`}
      >
        <p className="whitespace-pre-wrap">{message.text}</p>
        {message.cached ? (
          <p className="mt-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
            Saved answer
          </p>
        ) : null}
        {message.unknown ? <ContactCard /> : null}
      </div>
    </div>
  );
}
