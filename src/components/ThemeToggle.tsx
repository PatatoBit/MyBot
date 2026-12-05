"use client";

import { useEffect, useRef, useState } from "react";
import {
  THEME_STORAGE_KEY,
  applyTheme,
  isThemePreference,
  type ThemePreference,
} from "@/lib/theme";

const cycle: ThemePreference[] = ["system", "light", "dark"];
const SWAP_MS = 220;

const labels: Record<ThemePreference, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

function SunIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.1 5.1l1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M19.5 13.2A7.5 7.5 0 1 1 10.8 4.5 6 6 0 0 0 19.5 13.2Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SystemIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="12" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M8 19.5h8M12 16.5v3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function IconFor({ preference }: { preference: ThemePreference }) {
  if (preference === "light") return <SunIcon className="size-5 text-orange-500" />;
  if (preference === "dark") return <MoonIcon className="size-5 text-sky-500" />;
  return <SystemIcon className="size-5 text-ink" />;
}

export function ThemeToggle({ overContent = false }: { overContent?: boolean }) {
  const [preference, setPreference] = useState<ThemePreference>("light");
  const [outgoing, setOutgoing] = useState<ThemePreference | null>(null);
  const [ready, setReady] = useState(false);
  const clearOutgoingRef = useRef<number | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    const next = isThemePreference(stored) ? stored : "light";
    setPreference(next);
    applyTheme(next);
    setReady(true);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const current = window.localStorage.getItem(THEME_STORAGE_KEY);
      const pref = isThemePreference(current) ? current : "light";
      if (pref === "system") applyTheme("system");
    };
    media.addEventListener("change", onChange);
    return () => {
      media.removeEventListener("change", onChange);
      if (clearOutgoingRef.current !== null) {
        window.clearTimeout(clearOutgoingRef.current);
      }
    };
  }, []);

  function cycleTheme() {
    const index = cycle.indexOf(preference);
    const next = cycle[(index + 1) % cycle.length] ?? "light";
    if (next === preference) return;

    if (clearOutgoingRef.current !== null) {
      window.clearTimeout(clearOutgoingRef.current);
    }

    setOutgoing(preference);
    setPreference(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    applyTheme(next);

    clearOutgoingRef.current = window.setTimeout(() => {
      setOutgoing(null);
      clearOutgoingRef.current = null;
    }, SWAP_MS);
  }

  return (
    <div className="pointer-events-none absolute top-0 right-0 z-[var(--z-dropdown)] pt-[max(1rem,env(safe-area-inset-top))] pe-[max(1rem,env(safe-area-inset-right))] sm:pt-6 sm:pe-6">
      <button
        type="button"
        onClick={cycleTheme}
        aria-label={`Theme: ${labels[preference]}. Click to change.`}
        title={`Theme: ${labels[preference]}`}
        className={`pressable pointer-events-auto relative inline-flex size-11 items-center justify-center rounded-full transition-[opacity,transform,background-color,box-shadow] duration-150 ease-out hover:opacity-100 sm:size-10 ${
          !ready
            ? "opacity-0"
            : overContent
              ? "bg-bg opacity-100 shadow-[0_0_0_1px_var(--rule-strong)]"
              : "bg-bg/80 opacity-80"
        }`}
      >
        <span className="relative inline-flex size-5 items-center justify-center overflow-hidden">
          {outgoing ? (
            <span
              key={`out-${outgoing}`}
              className="theme-icon-out absolute inset-0 flex items-center justify-center"
              style={{
                animation: "theme-icon-out 160ms cubic-bezier(0.4, 0, 1, 1) forwards",
              }}
            >
              <IconFor preference={outgoing} />
            </span>
          ) : null}
          <span
            key={`in-${preference}`}
            className={`theme-icon-in flex items-center justify-center ${
              outgoing ? "absolute inset-0" : ""
            }`}
            style={
              outgoing
                ? {
                    animation:
                      "theme-icon-in 220ms cubic-bezier(0.32, 0.72, 0, 1) both",
                  }
                : undefined
            }
          >
            <IconFor preference={preference} />
          </span>
        </span>
      </button>
    </div>
  );
}
