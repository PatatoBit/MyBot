import { achievements } from "@/content/achievements";

export function AchievementsCard() {
  return (
    <div className="mt-3">
      <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
        Achievements
      </p>
      <ol>
        {achievements.map((item, index) => {
          const last = index === achievements.length - 1;
          return (
            <li
              key={item.title}
              className={`relative grid grid-cols-[0.625rem_minmax(0,1fr)] gap-x-3 ${
                last ? "" : "pb-4"
              }`}
            >
              <div className="relative">
                <span
                  className="relative z-10 mt-1.5 block size-2.5 rounded-full border-2 border-ink bg-bg"
                  aria-hidden="true"
                />
                {!last ? (
                  <span
                    className="absolute left-1/2 top-4 bottom-[-1.375rem] w-px -translate-x-1/2 bg-rule-strong"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-3">
                  <p className="min-w-0 flex-1 font-medium text-ink">
                    {item.title}
                  </p>
                  <span className="w-[4.75rem] shrink-0 text-end text-[12px] tabular-nums text-ink-muted">
                    {item.when ?? ""}
                  </span>
                </div>
                <p className="mt-0.5 text-[14px] leading-relaxed text-ink-soft">
                  {item.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
