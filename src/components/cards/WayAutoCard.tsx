import { wayautoCard } from "@/content/wayauto";

export function WayAutoCard() {
  return (
    <div className="mt-3">
      <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
        Working on
      </p>
      <a
        href={wayautoCard.href}
        target="_blank"
        rel="noreferrer"
        className="group block rounded-2xl border border-rule-strong bg-bg-elevated px-4 py-3.5 transition hover:bg-bg-hover"
      >
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-semibold text-ink">{wayautoCard.name}</p>
          <span className="shrink-0 text-[12px] text-ink-muted">
            {wayautoCard.status}
          </span>
        </div>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">
          {wayautoCard.tagline}
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
          {wayautoCard.blurb}
        </p>
        <p className="mt-3 text-[13px] text-ink underline decoration-dotted decoration-[color:var(--link-underline)] underline-offset-[3px] group-hover:decoration-ink">
          {wayautoCard.label}
        </p>
      </a>
    </div>
  );
}
