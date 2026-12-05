"use client";

import { useEffect, useState } from "react";
import { ageCard } from "@/content/age";
import { formatDecimalAge, getDecimalAge } from "@/lib/age";

export function AgeCard() {
  const [display, setDisplay] = useState(() => formatDecimalAge(getDecimalAge()));

  useEffect(() => {
    let frame = 0;

    const tick = () => {
      setDisplay(formatDecimalAge(getDecimalAge()));
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="mt-3">
      <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
        {ageCard.label}
      </p>
      <p
        className="font-sans text-[2rem] leading-none tracking-tight text-ink tabular-nums sm:text-[2.35rem]"
        aria-live="off"
      >
        {display}
      </p>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
        {ageCard.bornLine}
      </p>
    </div>
  );
}
