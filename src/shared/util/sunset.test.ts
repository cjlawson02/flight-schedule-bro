import { describe, expect, it } from "vitest";
import { getSunset } from "./sunset.js";

// San Luis Obispo County Regional (KSBP)
const KSBP = { latitude: 35.2368, longitude: -120.6424 };
const FIVE_MIN = 5 * 60_000;

function offsetMs(actual: Date | null, expectedIso: string): number {
  return actual ? Math.abs(actual.getTime() - Date.parse(expectedIso)) : Number.POSITIVE_INFINITY;
}

describe("getSunset", () => {
  it("matches winter solstice sunset at KSBP (~4:52 PM PST)", () => {
    expect(offsetMs(getSunset("2026-12-21", KSBP), "2026-12-22T00:52:00.000Z")).toBeLessThan(
      FIVE_MIN,
    );
  });

  it("matches summer solstice sunset at KSBP (~8:19 PM PDT)", () => {
    expect(offsetMs(getSunset("2026-06-21", KSBP), "2026-06-22T03:19:00.000Z")).toBeLessThan(
      FIVE_MIN,
    );
  });

  it("returns null during polar night", () => {
    expect(getSunset("2026-12-21", { latitude: 80, longitude: 0 })).toBeNull();
  });

  it("rejects malformed dates", () => {
    expect(() => getSunset("12/21/2026", KSBP)).toThrow(/YYYY-MM-DD/);
  });
});
