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
  it("is exactly 0 at birth midnight Bangkok", () => {
    const birth = birthdayInstantMs(PAT_BIRTH.year);
    assert.equal(getDecimalAge(birth), 0);
    assert.equal(formatDecimalAge(getDecimalAge(birth)), "0.000000000");
  });

  it("hits an exact integer at midnight on each birthday", () => {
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

  it("is just under the next age one ms before birthday midnight", () => {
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

  it("uses Bangkok midnight, not UTC midnight", () => {
    // 30 March 2026 00:00 Bangkok = 29 March 2026 17:00 UTC
    const bangkokMidnight = Date.UTC(2026, 2, 29, 17, 0, 0, 0);
    assert.equal(birthdayInstantMs(2026), bangkokMidnight);
    assert.equal(getDecimalAge(bangkokMidnight), 18);

    // One hour earlier is still 17.xxx in Bangkok (23:00 on the 29th)
    const before = bangkokMidnight - 3_600_000;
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
