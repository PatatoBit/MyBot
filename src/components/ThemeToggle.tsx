"use client";

import { useEffect, useState } from "react";
import {
  THEME_STORAGE_KEY,
  applyTheme,
  isThemePreference,
  type ThemePreference,
} from "@/lib/theme";

const cycle: ThemePreference[] = ["system", "light", "dark"];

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
  if (preference === "light") return <SunIcon className="size-4" />;
  if (preference === "dark") return <MoonIcon className="size-4" />;
  return <SystemIcon className="size-4" />;
}

export function ThemeToggle() {
  const [preference, setPreference] = useState<ThemePreference>("light");
  const [ready, setReady] = useState(false);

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
    return () => media.removeEventListener("change", onChange);
  }, []);

  function cycleTheme() {
    const index = cycle.indexOf(preference);
    const next = cycle[(index + 1) % cycle.length] ?? "light";
    setPreference(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    applyTheme(next);
  }

  return (
    <div className="flex w-full items-center justify-end border-b border-rule px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:px-6">
      <button
        type="button"
        onClick={cycleTheme}
        aria-label={`Theme: ${labels[preference]}. Click to change.`}
        title={`Theme: ${labels[preference]}`}
        className={`inline-flex items-center gap-1.5 rounded-full border border-rule-strong bg-bg-panel px-3 py-1.5 text-[13px] font-medium text-ink transition hover:bg-bg-hover ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      >
        <IconFor preference={preference} />
        <span>{labels[preference]}</span>
      </button>
    </div>
  );
}
