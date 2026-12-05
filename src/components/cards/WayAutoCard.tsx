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
        className="group block overflow-hidden rounded-2xl border border-rule-strong bg-bg-elevated transition hover:bg-bg-hover"
      >
        <div className="relative aspect-[120/63] overflow-hidden bg-bg-panel">
          <img
            src={wayautoCard.bannerSrc}
            alt=""
            className="size-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        </div>
        <div className="relative px-4 pb-3.5 pt-0">
          <img
            src={wayautoCard.iconSrc}
            alt=""
            className="absolute -top-6 left-4 size-12 rounded-[22%] border-[3px] border-bg-elevated shadow-sm"
          />
          <div className="flex items-start justify-between gap-3 pt-8">
            <div className="min-w-0">
              <p className="font-semibold text-ink">{wayautoCard.name}</p>
              <p className="mt-0.5 text-[14px] leading-relaxed text-ink-soft">
                {wayautoCard.tagline}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
                {wayautoCard.blurb}
              </p>
              <p className="mt-3 text-[13px] text-ink underline decoration-dotted decoration-[color:var(--link-underline)] underline-offset-[3px] group-hover:decoration-ink">
                {wayautoCard.label}
              </p>
            </div>
            <span className="shrink-0 pt-0.5 text-[12px] text-ink-muted">
              {wayautoCard.status}
            </span>
          </div>
        </div>
      </a>
    </div>
  );
}
