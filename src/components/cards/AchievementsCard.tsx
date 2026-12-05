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
            <li key={item.title} className="relative flex gap-3">
              <div className="relative flex w-3 shrink-0 flex-col items-center">
                <span
                  className="mt-1.5 size-2.5 shrink-0 rounded-full border-2 border-ink bg-bg"
                  aria-hidden="true"
                />
                {!last ? (
                  <span
                    className="mt-1 w-px flex-1 bg-rule-strong"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
              <div className={last ? "pb-0" : "pb-4"}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium text-ink">{item.title}</p>
                  {item.when ? (
                    <span className="shrink-0 text-[12px] tabular-nums text-ink-muted">
                      {item.when}
                    </span>
                  ) : null}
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
