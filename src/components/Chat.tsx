"use client";

import {
  FormEvent,
  RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { ageAnswer } from "@/content/age";
import { isCardId, type CardId } from "@/content/cards";
import { suggestionChips } from "@/content/chips";
import { contactBlurb } from "@/content/contact";
import {
  intro,
  openingAssistantText,
  openingUserQuestion,
} from "@/content/site";
import { isAgeQuestion } from "@/lib/age";
import { MessageAttachment } from "./cards/MessageAttachment";
import { ThemeToggle } from "./ThemeToggle";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  at: string;
  card?: CardId;
  cached?: boolean;
  error?: boolean;
  typing?: boolean;
  intro?: boolean;
};

type ChatResponse = {
  answer?: string;
  card?: CardId;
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

function nowIso() {
  return new Date().toISOString();
}

function formatThailandTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: intro.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

function ArrowUpIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 19V5M5 12l7-7 7 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function createOpeningMessages(): ChatMessage[] {
  const at = nowIso();
  return [
    {
      id: "opening-user",
      role: "user",
      text: openingUserQuestion,
      at,
    },
    {
      id: "opening-assistant",
      role: "assistant",
      text: openingAssistantText,
      at,
      typing: true,
      intro: true,
      card: "contacts",
    },
  ];
}

export function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>(createOpeningMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [usedChipIds, setUsedChipIds] = useState<string[]>(["who"]);
  const [typingTick, setTypingTick] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const isTyping = messages.some((m) => m.typing);
  const busy = pending || isTyping;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending, typingTick]);

  function finishTyping(id: string) {
    setMessages((current) =>
      current.map((message) =>
        message.id === id ? { ...message, typing: false } : message,
      ),
    );
    inputRef.current?.focus();
  }

  function pushAssistant(reply: Omit<ChatMessage, "id" | "role" | "typing" | "at">) {
    const id = newId();
    setMessages((current) => [
      ...current,
      {
        ...reply,
        id,
        role: "assistant",
        at: nowIso(),
        typing: !reply.error,
      },
    ]);
  }

  function handleChip(chipId: string) {
    const chip = suggestionChips.find((item) => item.id === chipId);
    if (!chip || busy) return;

    setUsedChipIds((current) =>
      current.includes(chip.id) ? current : [...current, chip.id],
    );
    const at = nowIso();
    setMessages((current) => [
      ...current,
      { id: newId(), role: "user", text: chip.question, at },
      {
        id: newId(),
        role: "assistant",
        text: chip.answer,
        at,
        card: chip.card,
        typing: true,
      },
    ]);
    inputRef.current?.focus();
  }

  async function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed || busy) return;

    const userMessage: ChatMessage = {
      id: newId(),
      role: "user",
      text: trimmed,
      at: nowIso(),
    };
    setMessages((current) => [...current, userMessage]);
    setInput("");

    if (isAgeQuestion(trimmed)) {
      pushAssistant({ text: ageAnswer, card: "age" });
      if (inputRef.current) {
        inputRef.current.style.height = "auto";
        inputRef.current.focus();
      }
      return;
    }

    setPending(true);
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.focus();
    }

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
        pushAssistant({ text: contactBlurb, card: "contacts" });
        return;
      }

      if (!response.ok || data.error || !data.answer) {
        pushAssistant({
          text:
            data.error ??
            "Something went wrong while answering. Please try again.",
          error: true,
        });
        return;
      }

      pushAssistant({
        text: data.answer ?? "",
        card: data.card && isCardId(data.card) ? data.card : undefined,
        cached: data.cached,
      });
    } catch {
      pushAssistant({
        text: "Could not reach the chat server. Check that the app is running, then try again.",
        error: true,
      });
    } finally {
      setPending(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(input);
  }

  function onInputChange(value: string) {
    setInput(value);
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }

  const remainingChips = suggestionChips.filter(
    (chip) => !usedChipIds.includes(chip.id),
  );
  const canSend = !busy && input.trim().length > 0;

  return (
    <div className="flex h-[100dvh] flex-col bg-bg text-ink">
      <ThemeToggle />
      <section className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-4 pt-2 sm:px-6">
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            className="chat-scroll min-h-0 flex-1 overflow-y-auto py-4 pe-3 sm:pe-4"
            aria-live="polite"
          >
            <div className="flex flex-col gap-6">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onTypingProgress={() => setTypingTick((n) => n + 1)}
                  onTypingDone={() => finishTyping(message.id)}
                />
              ))}

              {pending ? (
                <div className="flex items-start gap-3">
                  <AssistantGlyph />
                  <div className="min-w-0 flex-1 pt-0.5">
                    <SenderMeta at={nowIso()} />
                    <p className="mt-1 text-[15px] text-ink-muted">
                      Thinking
                      <span className="ml-0.5 inline-flex gap-0.5">
                        <span className="animate-[gpt-pulse_1s_ease-in-out_infinite]">
                          .
                        </span>
                        <span className="animate-[gpt-pulse_1s_ease-in-out_150ms_infinite]">
                          .
                        </span>
                        <span className="animate-[gpt-pulse_1s_ease-in-out_300ms_infinite]">
                          .
                        </span>
                      </span>
                    </p>
                  </div>
                </div>
              ) : null}

              <div ref={endRef} />
            </div>
          </div>

          {remainingChips.length > 0 && !busy ? (
            <div className="flex flex-wrap justify-end gap-2 pb-3">
              {remainingChips.map((chip, index) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => handleChip(chip.id)}
                  disabled={busy}
                  style={{ animationDelay: `${index * 55}ms` }}
                  className="animate-[chip-fade-in_0.35s_ease-out_both] rounded-full border border-rule-strong bg-transparent px-3.5 py-2 font-sans text-[15px] leading-relaxed text-ink transition hover:bg-bg-hover disabled:opacity-50"
                >
                  {chip.question}
                </button>
              ))}
            </div>
          ) : null}

          <div className="pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1">
            <Composer
              input={input}
              canSend={canSend}
              inputRef={inputRef}
              onChange={onInputChange}
              onSubmit={onSubmit}
            />
            <p className="mt-2 text-center text-[11px] text-ink-muted">
              Answers come from Pat&apos;s public notes. May be incomplete.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function Composer({
  input,
  canSend,
  inputRef,
  onChange,
  onSubmit,
}: {
  input: string;
  canSend: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="w-full">
      <label htmlFor="question" className="sr-only">
        Ask a question about Pat
      </label>
      <div className="flex items-end gap-1 rounded-[28px] bg-bg-panel py-2 pr-2 pl-5 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <textarea
          id="question"
          ref={inputRef}
          value={input}
          rows={1}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              if (canSend) onSubmit(event);
            }
          }}
          placeholder="Ask anything about Pat"
          autoComplete="off"
          className="max-h-[200px] min-h-10 w-full resize-none bg-transparent py-2 pr-1 pl-2 text-[16px] leading-6 text-ink outline-none placeholder:text-ink-muted"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          className={`mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-full transition ${
            canSend
              ? "bg-send text-send-ink hover:bg-accent-hover"
              : "bg-bg-hover text-ink-muted"
          } disabled:cursor-not-allowed`}
        >
          <ArrowUpIcon className="size-4" />
        </button>
      </div>
    </form>
  );
}

function AssistantGlyph() {
  return (
    <span
      className="mt-0.5 flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-bg-panel"
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={intro.avatarSrc} alt="" className="size-full object-cover" />
    </span>
  );
}

function SenderMeta({ at }: { at: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5 text-[13px] leading-none text-ink-muted">
      <span className="font-medium text-ink">{intro.sender}</span>
      <span aria-hidden="true">·</span>
      <time
        dateTime={at}
        className="group/time relative cursor-default border-b border-dotted border-[color:var(--link-underline)] tabular-nums"
      >
        {formatThailandTime(at)}
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+0.45rem)] left-1/2 z-20 -translate-x-1/2 translate-y-1 rounded-md px-2 py-1 text-[11px] whitespace-nowrap opacity-0 transition duration-150 group-hover/time:translate-y-0 group-hover/time:opacity-100 group-focus-visible/time:translate-y-0 group-focus-visible/time:opacity-100"
          style={{ background: "var(--tooltip-bg)", color: "var(--tooltip-ink)" }}
        >
          {intro.timezone} · GMT+7
        </span>
      </time>
    </p>
  );
}

function TypingCursor() {
  return (
    <span
      className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.15em] bg-ink-soft align-baseline animate-[gpt-pulse_1s_ease-in-out_infinite]"
      aria-hidden="true"
    />
  );
}

function renderTypedBio(count: number) {
  const before = intro.bioBefore;
  const emphasis = intro.bioEmphasis;
  const after = intro.bioAfter;

  if (count <= before.length) {
    return before.slice(0, count);
  }

  if (count <= before.length + emphasis.length) {
    return (
      <>
        {before}
        <strong className="font-semibold text-ink">
          {emphasis.slice(0, count - before.length)}
        </strong>
      </>
    );
  }

  return (
    <>
      {before}
      <strong className="font-semibold text-ink">{emphasis}</strong>
      {after.slice(0, count - before.length - emphasis.length)}
    </>
  );
}

function OpeningIntro({
  typing = false,
  onProgress,
  onDone,
}: {
  typing?: boolean;
  onProgress?: () => void;
  onDone?: () => void;
}) {
  const fullBio = `${intro.bioBefore}${intro.bioEmphasis}${intro.bioAfter}`;
  const [headlineCount, setHeadlineCount] = useState(
    typing ? 0 : intro.headline.length,
  );
  const [bioCount, setBioCount] = useState(typing ? 0 : fullBio.length);
  const [phase, setPhase] = useState<"headline" | "bio" | "done">(
    typing ? "headline" : "done",
  );
  const doneRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onDoneRef.current = onDone;
  }, [onProgress, onDone]);

  useEffect(() => {
    if (!typing) {
      setHeadlineCount(intro.headline.length);
      setBioCount(fullBio.length);
      setPhase("done");
      return;
    }

    doneRef.current = false;
    setHeadlineCount(0);
    setBioCount(0);
    setPhase("headline");

    let headlineIndex = 0;
    let bioIndex = 0;
    let mode: "headline" | "pause" | "bio" = "headline";
    let pauseUntil = 0;
    const delay = 22;

    const id = window.setInterval(() => {
      if (mode === "headline") {
        headlineIndex = Math.min(intro.headline.length, headlineIndex + 1);
        setHeadlineCount(headlineIndex);
        onProgressRef.current?.();
        if (headlineIndex >= intro.headline.length) {
          mode = "pause";
          pauseUntil = Date.now() + 180;
          setPhase("bio");
        }
        return;
      }

      if (mode === "pause") {
        if (Date.now() < pauseUntil) return;
        mode = "bio";
        return;
      }

      bioIndex = Math.min(fullBio.length, bioIndex + 1);
      setBioCount(bioIndex);
      onProgressRef.current?.();
      if (bioIndex >= fullBio.length) {
        window.clearInterval(id);
        setPhase("done");
        if (!doneRef.current) {
          doneRef.current = true;
          onDoneRef.current?.();
        }
      }
    }, delay);

    return () => window.clearInterval(id);
  }, [typing, fullBio]);

  return (
    <div className="space-y-2">
      <p className="font-semibold text-ink">
        {intro.headline.slice(0, headlineCount)}
        {typing && phase === "headline" ? <TypingCursor /> : null}
      </p>
      {headlineCount >= intro.headline.length ? (
        <p>
          {renderTypedBio(bioCount)}
          {typing && phase === "bio" ? <TypingCursor /> : null}
        </p>
      ) : null}
    </div>
  );
}

function TypewriterText({
  text,
  onProgress,
  onDone,
}: {
  text: string;
  onProgress?: () => void;
  onDone?: () => void;
}) {
  const [shown, setShown] = useState("");
  const doneRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onDoneRef.current = onDone;
  }, [onProgress, onDone]);

  useEffect(() => {
    doneRef.current = false;
    setShown("");
    if (!text) {
      onDoneRef.current?.();
      return;
    }

    let index = 0;
    const step =
      text.length > 800 ? 4 : text.length > 360 ? 3 : text.length > 160 ? 2 : 1;
    const delay = 22;

    const id = window.setInterval(() => {
      index = Math.min(text.length, index + step);
      setShown(text.slice(0, index));
      onProgressRef.current?.();
      if (index >= text.length) {
        window.clearInterval(id);
        if (!doneRef.current) {
          doneRef.current = true;
          onDoneRef.current?.();
        }
      }
    }, delay);

    return () => window.clearInterval(id);
  }, [text]);

  return (
    <p className="whitespace-pre-wrap">
      {shown}
      <TypingCursor />
    </p>
  );
}

function MessageBubble({
  message,
  onTypingProgress,
  onTypingDone,
}: {
  message: ChatMessage;
  onTypingProgress?: () => void;
  onTypingDone?: () => void;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] animate-[chip-fade-in_0.35s_ease-out_both] rounded-[22px] bg-bg-hover px-4 py-2.5 text-[15px] leading-relaxed text-ink sm:max-w-[75%]">
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <AssistantGlyph />
      <div
        className={`min-w-0 flex-1 pt-0.5 text-[15px] leading-relaxed ${
          message.error ? "text-danger" : "text-ink-soft"
        }`}
      >
        <SenderMeta at={message.at} />
        <div className="mt-1.5">
          {message.intro ? (
            <OpeningIntro
              typing={Boolean(message.typing)}
              onProgress={onTypingProgress}
              onDone={onTypingDone}
            />
          ) : message.typing ? (
            <TypewriterText
              text={message.text}
              onProgress={onTypingProgress}
              onDone={onTypingDone}
            />
          ) : (
            <p className="whitespace-pre-wrap">{message.text}</p>
          )}
        </div>
        {!message.typing && message.cached ? (
          <p className="mt-2 text-[11px] text-ink-muted">Cached answer</p>
        ) : null}
        {!message.typing ? <MessageAttachment card={message.card} /> : null}
      </div>
    </div>
  );
}
