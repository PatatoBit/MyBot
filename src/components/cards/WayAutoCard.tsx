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
        className="pressable group block overflow-hidden rounded-2xl bg-bg-elevated shadow-[var(--elevation-raised)] transition-[background-color,transform] duration-150 ease-out hover:bg-bg-hover"
      >
        <div className="relative aspect-[120/63] overflow-hidden bg-bg-panel">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={wayautoCard.bannerSrc}
            alt=""
            width={1200}
            height={630}
            className="size-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
          />
          <span
            className="pointer-events-none absolute inset-0 image-outline"
            aria-hidden="true"
          />
        </div>
        <div className="relative px-3.5 pb-3.5 pt-0 sm:px-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={wayautoCard.iconSrc}
            alt=""
            width={48}
            height={48}
            className="absolute -top-6 left-3.5 size-12 rounded-[22%] image-outline sm:left-4"
          />
          <div className="flex items-start justify-between gap-3 pt-8">
            <div className="min-w-0">
              <p className="font-semibold text-ink">{wayautoCard.name}</p>
              <p className="mt-0.5 text-[14px] leading-relaxed text-ink-soft sm:text-[15px]">
                {wayautoCard.tagline}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-muted sm:text-[14px]">
                {wayautoCard.blurb}
              </p>
              <p className="mt-3 text-[13px] text-ink underline decoration-dotted decoration-[color:var(--link-underline)] underline-offset-[3px] transition-[text-decoration-color] duration-150 ease-out group-hover:decoration-ink">
                {wayautoCard.label}
              </p>
            </div>
            <span className="shrink-0 pt-0.5 text-[12px] tabular-nums text-ink-muted">
              {wayautoCard.status}
            </span>
          </div>
        </div>
      </a>
    </div>
  );
}
