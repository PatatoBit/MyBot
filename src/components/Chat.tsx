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
import { suggestionChips, type SuggestionChip } from "@/content/chips";
import { askPatBlurb } from "@/content/contact";
import {
  intro,
  openingAssistantText,
  openingUserQuestion,
} from "@/content/site";
import { isAgeQuestion } from "@/lib/age";
import { InlineMarkdown } from "@/lib/inline-markdown";
import { MessageAttachment } from "./cards/MessageAttachment";
import { ThemeToggle } from "./ThemeToggle";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  at: string;
  card?: CardId;
  askQuestion?: string;
  cached?: boolean;
  error?: boolean;
  typing?: boolean;
  intro?: boolean;
  animate?: boolean;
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
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: intro.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
  return `GMT+7 · ${time}`;
}

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      animate: false,
    },
    {
      id: "opening-assistant",
      role: "assistant",
      text: openingAssistantText,
      at,
      typing: true,
      intro: true,
      card: "contacts",
      animate: false,
    },
  ];
}

export function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>(createOpeningMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [usedChipIds, setUsedChipIds] = useState<string[]>(["who"]);
  const [toggleOverContent, setToggleOverContent] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isTyping = messages.some((m) => m.typing);
  const busy = pending || isTyping;

  function stickToBottom(smooth = false) {
    const scroller = scrollRef.current;
    if (!scroller) return;

    if (smooth && !prefersReducedMotion()) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      return;
    }

    scroller.scrollTop = scroller.scrollHeight;
  }

  function refocusComposerIfActive() {
    const el = inputRef.current;
    if (!el) return;
    const active = document.activeElement;
    // Keep focus only if the user is already in the composer (textarea or send).
    if (active !== el && !el.form?.contains(active)) return;
    el.focus();
  }

  function resetComposerHeight() {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
  }

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    const update = () => {
      if (scroller.scrollTop <= 12) {
        setToggleOverContent(false);
        return;
      }

      const toggle = scroller.parentElement?.querySelector<HTMLElement>(
        'button[aria-label^="Theme"]',
      );
      const column = scroller.firstElementChild;
      if (!toggle || !column) {
        setToggleOverContent(false);
        return;
      }

      const toggleRect = toggle.getBoundingClientRect();
      const columnRect = column.getBoundingClientRect();
      const overlaps =
        columnRect.right > toggleRect.left &&
        columnRect.left < toggleRect.right;
      setToggleOverContent(overlaps);
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      scroller.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    stickToBottom(!isTyping);
  }, [messages, pending, isTyping]);

  function finishTyping(id: string) {
    setMessages((current) =>
      current.map((message) =>
        message.id === id ? { ...message, typing: false } : message,
      ),
    );
    refocusComposerIfActive();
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
        animate: true,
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
      { id: newId(), role: "user", text: chip.question, at, animate: true },
      {
        id: newId(),
        role: "assistant",
        text: chip.answer,
        at,
        card: chip.card,
        typing: true,
        animate: true,
      },
    ]);
  }

  async function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed || busy) return;

    const userMessage: ChatMessage = {
      id: newId(),
      role: "user",
      text: trimmed,
      at: nowIso(),
      animate: true,
    };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    resetComposerHeight();
    refocusComposerIfActive();

    if (isAgeQuestion(trimmed)) {
      pushAssistant({ text: ageAnswer, card: "age" });
      return;
    }

    setPending(true);

    // Capture prior turns before this question (messages state is still pre-append).
    // Ask-Pat UI blurbs must go back as UNKNOWN so the model keeps the protocol
    // instead of echoing the leave-an-email copy (which skips the form).
    const history = messages
      .filter((message) => !message.error && message.text.trim().length > 0)
      .map((message) => ({
        role: message.role,
        content:
          message.role === "assistant" && message.card === "ask-pat"
            ? "UNKNOWN"
            : message.text,
      }));

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, history }),
      });

      let data: ChatResponse = {};
      try {
        data = (await response.json()) as ChatResponse;
      } catch {
        data = { error: "The chat could not read the server reply." };
      }

      if (data.unknown) {
        pushAssistant({
          text: askPatBlurb,
          card: "ask-pat",
          askQuestion: trimmed,
        });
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
      refocusComposerIfActive();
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
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  const remainingChips = suggestionChips.filter(
    (chip) => !usedChipIds.includes(chip.id),
  );
  const canSend = !busy && input.trim().length > 0;

  return (
    <div className="relative flex h-[100dvh] flex-col bg-bg text-ink">
      <ThemeToggle overContent={toggleOverContent} />
      <div
        ref={scrollRef}
        className="chat-scroll min-h-0 flex-1 overflow-y-auto"
        aria-live="polite"
      >
        <div className="mx-auto w-full max-w-3xl px-4 pt-[max(3.75rem,calc(env(safe-area-inset-top)+1rem+2.75rem))] pb-4 sm:px-6 sm:pt-[calc(1.5rem+2.5rem)] sm:pb-5">
          <div className="flex flex-col gap-5 sm:gap-6">
            {messages.map((message, index) => {
              const isLatest =
                index === messages.length - 1 && message.role === "assistant";
              const showChips =
                isLatest &&
                !message.typing &&
                !pending &&
                remainingChips.length > 0;

              return (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onTypingProgress={() => stickToBottom()}
                  onTypingDone={() => finishTyping(message.id)}
                  suggestionChips={showChips ? remainingChips : undefined}
                  onSuggestion={handleChip}
                  suggestionsBusy={busy}
                />
              );
            })}

            {pending ? (
              <div className="flex items-start gap-2.5 sm:gap-3">
                <AssistantGlyph />
                <div className="min-w-0 flex-1 pt-0.5">
                  <SenderMeta at={nowIso()} />
                  <p className="mt-1 text-base text-ink-muted">
                    Thinking
                    <span className="ml-0.5 inline-flex gap-0.5">
                      <span className="gpt-pulse animate-[gpt-pulse_1s_ease-in-out_infinite]">
                        .
                      </span>
                      <span className="gpt-pulse animate-[gpt-pulse_1s_ease-in-out_150ms_infinite]">
                        .
                      </span>
                      <span className="gpt-pulse animate-[gpt-pulse_1s_ease-in-out_300ms_infinite]">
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
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <div className="pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1">
          <Composer
            input={input}
            canSend={canSend}
            inputRef={inputRef}
            onChange={onInputChange}
            onSubmit={onSubmit}
          />
          <p className="mt-2 px-1 text-center text-[11px] leading-snug text-ink-muted">
            Answers come from Pat&apos;s public notes. May be incomplete.
          </p>
        </div>
      </div>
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
      <div className="flex items-end gap-1 rounded-[26px] bg-bg-panel py-1.5 pr-1.5 pl-4 shadow-[var(--elevation-raised)] sm:rounded-[28px] sm:py-2 sm:pr-2 sm:pl-5">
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
          enterKeyHint="send"
          className="max-h-[160px] min-h-11 w-full resize-none bg-transparent py-2.5 pr-1 pl-1 text-[16px] leading-6 text-ink outline-none placeholder:text-ink-muted sm:min-h-10 sm:py-2 sm:pl-2"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          className={`pressable mb-0.5 flex size-11 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform,opacity] duration-150 ease-out sm:size-10 ${
            canSend
              ? "bg-send text-send-ink hover:bg-accent-hover"
              : "bg-bg-hover text-ink-muted"
          } disabled:cursor-not-allowed`}
        >
          <ArrowUpIcon className="size-4 translate-y-px" />
        </button>
      </div>
    </form>
  );
}

function AssistantGlyph() {
  return (
    <span
      className="mt-0.5 flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-bg-panel image-outline"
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
        tabIndex={0}
        className="group/time relative cursor-default border-b border-dotted border-[color:var(--link-underline)] tabular-nums"
      >
        {formatThailandTime(at)}
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+0.45rem)] left-1/2 z-[var(--z-tooltip)] -translate-x-1/2 translate-y-1 rounded-md px-2 py-1 text-[11px] whitespace-nowrap opacity-0 transition-[opacity,transform] duration-125 ease-out group-hover/time:translate-y-0 group-hover/time:opacity-100 group-focus-visible/time:translate-y-0 group-focus-visible/time:opacity-100"
          style={{ background: "var(--tooltip-bg)", color: "var(--tooltip-ink)" }}
        >
          {intro.timezone}
        </span>
      </time>
    </p>
  );
}

function TypingCursor() {
  return (
    <span
      className="typing-cursor ml-0.5 inline-block w-[2px] bg-ink-soft align-text-bottom animate-[gpt-pulse_1s_ease-in-out_infinite]"
      style={{ height: "1em" }}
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
    if (!typing || prefersReducedMotion()) {
      setHeadlineCount(intro.headline.length);
      setBioCount(fullBio.length);
      setPhase("done");
      if (typing && !doneRef.current) {
        doneRef.current = true;
        onDoneRef.current?.();
      }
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
    const delay = 10;

    const id = window.setInterval(() => {
      if (mode === "headline") {
        headlineIndex = Math.min(intro.headline.length, headlineIndex + 1);
        setHeadlineCount(headlineIndex);
        onProgressRef.current?.();
        if (headlineIndex >= intro.headline.length) {
          mode = "pause";
          pauseUntil = Date.now() + 80;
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

  const showCursor = typing && phase !== "done";
  const finishedBio = (
    <>
      {intro.bioBefore}
      <strong className="font-semibold text-ink">{intro.bioEmphasis}</strong>
      {intro.bioAfter}
    </>
  );

  return (
    <div className="relative">
      {/* Reserve final height so mobile layout does not jump while typing. */}
      <div className="invisible space-y-2" aria-hidden="true">
        <p className="font-semibold text-ink">{intro.headline}</p>
        <p>{finishedBio}</p>
      </div>
      <div className="absolute inset-0 space-y-2">
        <p className="font-semibold text-ink">
          {intro.headline.slice(0, headlineCount)}
          {showCursor && phase === "headline" ? <TypingCursor /> : null}
        </p>
        {headlineCount >= intro.headline.length ? (
          <p>
            {renderTypedBio(bioCount)}
            {showCursor && phase === "bio" ? <TypingCursor /> : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function AssistantMessageText({
  text,
  typing = false,
  onProgress,
  onDone,
}: {
  text: string;
  typing?: boolean;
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
    if (!typing) return;

    doneRef.current = false;
    let index = 0;
    const step =
      !text || prefersReducedMotion()
        ? text.length || 1
        : text.length > 800
          ? 4
          : text.length > 360
            ? 3
            : text.length > 160
              ? 2
              : 1;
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
  }, [text, typing]);

  // Same markdown renderer while typing and after — no layout swap on finish.
  const display = typing ? shown : text;
  const showCursor = typing && shown.length < text.length;

  return (
    <p className="whitespace-pre-wrap">
      <InlineMarkdown text={display} />
      {showCursor ? <TypingCursor /> : null}
    </p>
  );
}

function MessageBubble({
  message,
  onTypingProgress,
  onTypingDone,
  suggestionChips: chips,
  onSuggestion,
  suggestionsBusy = false,
}: {
  message: ChatMessage;
  onTypingProgress?: () => void;
  onTypingDone?: () => void;
  suggestionChips?: SuggestionChip[];
  onSuggestion?: (chipId: string) => void;
  suggestionsBusy?: boolean;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div
          className={`max-w-[min(85%,24rem)] rounded-[22px] bg-bg-hover px-3.5 py-2.5 text-base leading-relaxed text-ink sm:max-w-[75%] sm:px-4 ${
            message.animate ? "rise-in" : ""
          }`}
        >
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-start gap-2.5 sm:gap-3 ${
        message.animate ? "rise-in" : ""
      }`}
    >
      <AssistantGlyph />
      <div
        className={`min-w-0 flex-1 pt-0.5 text-base leading-relaxed ${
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
          ) : (
            <AssistantMessageText
              text={message.text}
              typing={Boolean(message.typing)}
              onProgress={onTypingProgress}
              onDone={onTypingDone}
            />
          )}
        </div>
        {!message.typing && message.cached ? (
          <p className="mt-2 text-[11px] text-ink-muted">Cached answer</p>
        ) : null}
        {!message.typing ? (
          <MessageAttachment
            card={message.card}
            askQuestion={message.askQuestion}
          />
        ) : null}
        {chips && chips.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.map((chip, index) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => onSuggestion?.(chip.id)}
                disabled={suggestionsBusy}
                style={{ animationDelay: `${index * 45}ms` }}
                className="pressable rise-in min-h-11 max-w-full rounded-full border border-rule-strong bg-transparent px-3.5 py-2 text-left font-sans text-[15px] leading-snug text-ink transition-[background-color,border-color,opacity,transform] duration-150 ease-out hover:bg-bg-hover disabled:opacity-50 sm:min-h-10 sm:text-[15px]"
              >
                {chip.question}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
