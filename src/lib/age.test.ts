import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AGE_FRACTION_DIGITS,
  birthdayInstantMs,
  formatDecimalAge,
  getDecimalAge,
  isAgeQuestion,
  PAT_BIRTH,
} from "./age";

describe("getDecimalAge", () => {
  it("is exactly 0 at birth noon Bangkok", () => {
    const birth = birthdayInstantMs(PAT_BIRTH.year);
    assert.equal(getDecimalAge(birth), 0);
    assert.equal(formatDecimalAge(getDecimalAge(birth)), "0.000000000");
  });

  it("hits an exact integer at noon on each birthday", () => {
    for (const year of [2009, 2018, 2026, 2027]) {
      const instant = birthdayInstantMs(year);
      const age = getDecimalAge(instant);
      assert.equal(age, year - PAT_BIRTH.year);
      assert.equal(
        formatDecimalAge(age),
        `${year - PAT_BIRTH.year}.${"0".repeat(AGE_FRACTION_DIGITS)}`,
      );
    }
  });

  it("is just under the next age one ms before birthday noon", () => {
    const next = birthdayInstantMs(2026);
    const age = getDecimalAge(next - 1);
    assert.ok(age < 18);
    assert.ok(age > 17.999);
  });

  it("is mid-year around halfway between birthdays", () => {
    const start = birthdayInstantMs(2025);
    const end = birthdayInstantMs(2026);
    const mid = start + (end - start) / 2;
    const age = getDecimalAge(mid);
    assert.ok(Math.abs(age - 17.5) < 1e-9);
  });

  it("uses Bangkok noon, not UTC noon", () => {
    // 30 March 2026 12:00 Bangkok = 30 March 2026 05:00 UTC
    const bangkokNoon = Date.UTC(2026, 2, 30, 5, 0, 0, 0);
    assert.equal(birthdayInstantMs(2026), bangkokNoon);
    assert.equal(getDecimalAge(bangkokNoon), 18);

    // One hour earlier is still 17.xxx in Bangkok (11:00 on the 30th)
    const before = bangkokNoon - 3_600_000;
    const age = getDecimalAge(before);
    assert.ok(age < 18);
    assert.ok(age > 17);
  });
});

describe("isAgeQuestion", () => {
  it("matches common age and birthday phrasings", () => {
    assert.equal(isAgeQuestion("How old is Pat?"), true);
    assert.equal(isAgeQuestion("what's pat's age"), true);
    assert.equal(isAgeQuestion("When is your birthday?"), true);
    assert.equal(isAgeQuestion("When was Pat born?"), true);
    assert.equal(isAgeQuestion("How many years old are you?"), true);
    assert.equal(isAgeQuestion("how long has Pat been alive?"), true);
    assert.equal(isAgeQuestion("How long has he lived?"), true);
  });

  it("ignores unrelated questions", () => {
    assert.equal(isAgeQuestion("What is WayAuto?"), false);
    assert.equal(isAgeQuestion("Who is Pat?"), false);
    assert.equal(isAgeQuestion("What has Pat achieved?"), false);
  });
});
