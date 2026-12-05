import { normalizeQuestion } from "./normalize";

/** Pat's birthday at local midnight in Asia/Bangkok (UTC+7, no DST). */
export const PAT_BIRTH = {
  year: 2008,
  month: 3,
  day: 30,
  timeZone: "Asia/Bangkok",
  utcOffsetHours: 7,
} as const;

export const AGE_FRACTION_DIGITS = 9;

export function bangkokLocalToUtcMs(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  ms = 0,
): number {
  return Date.UTC(
    year,
    month - 1,
    day,
    hour - PAT_BIRTH.utcOffsetHours,
    minute,
    second,
    ms,
  );
}

/** Birthday rollover at 00:00 midnight Asia/Bangkok. */
export function birthdayInstantMs(year: number): number {
  return bangkokLocalToUtcMs(year, PAT_BIRTH.month, PAT_BIRTH.day, 0);
}

function bangkokYearMonthDay(ms: number): {
  year: number;
  month: number;
  day: number;
} {
  const shifted = new Date(ms + PAT_BIRTH.utcOffsetHours * 3_600_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

/**
 * Continuous age in years. Exact integers land at 00:00 Asia/Bangkok on 30 March.
 * Between birthdays the fractional part is progress through that Bangkok year.
 */
export function getDecimalAge(now: Date | number = Date.now()): number {
  const nowMs = typeof now === "number" ? now : now.getTime();
  const birthMs = birthdayInstantMs(PAT_BIRTH.year);
  if (nowMs < birthMs) return 0;

  const { year: bangkokYear } = bangkokYearMonthDay(nowMs);
  let completedBirthdayYear = bangkokYear;
  let lastBirthday = birthdayInstantMs(completedBirthdayYear);
  if (nowMs < lastBirthday) {
    completedBirthdayYear -= 1;
    lastBirthday = birthdayInstantMs(completedBirthdayYear);
  }

  const nextBirthday = birthdayInstantMs(completedBirthdayYear + 1);
  const wholeYears = completedBirthdayYear - PAT_BIRTH.year;
  const span = nextBirthday - lastBirthday;
  if (span <= 0) return wholeYears;

  return wholeYears + (nowMs - lastBirthday) / span;
}

export function formatDecimalAge(
  age: number,
  fractionDigits = AGE_FRACTION_DIGITS,
): string {
  return age.toFixed(fractionDigits);
}

const AGE_QUESTION_RE =
  /\b(how old|years old|your age|pat'?s age|his age|my age|birthday|date of birth|when .+ born|born|how long .+ (alive|lived)|been alive)\b/;

export function isAgeQuestion(question: string): boolean {
  const normalized = normalizeQuestion(question);
  if (!normalized) return false;
  return AGE_QUESTION_RE.test(normalized);
}
