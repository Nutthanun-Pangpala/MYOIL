import { describe, expect, it } from "vitest";
import { defaultRouteDay, needsTodayConfirm } from "./route-day";

describe("defaultRouteDay", () => {
  it("opens today in the morning", () => {
    expect(defaultRouteDay("2026-12-14", 0)).toBe("2026-12-14");
    expect(defaultRouteDay("2026-12-14", 8)).toBe("2026-12-14");
    expect(defaultRouteDay("2026-12-14", 11)).toBe("2026-12-14");
  });
  it("opens tomorrow from noon (the evening the admin plans the next day)", () => {
    expect(defaultRouteDay("2026-12-13", 12)).toBe("2026-12-14");
    expect(defaultRouteDay("2026-12-13", 20)).toBe("2026-12-14");
    expect(defaultRouteDay("2026-12-31", 23)).toBe("2027-01-01");
  });
});

describe("needsTodayConfirm", () => {
  it("asks only for today in the afternoon", () => {
    expect(needsTodayConfirm("2026-12-13", "2026-12-13", 20)).toBe(true);
    expect(needsTodayConfirm("2026-12-13", "2026-12-13", 8)).toBe(false);
    expect(needsTodayConfirm("2026-12-14", "2026-12-13", 20)).toBe(false);
    expect(needsTodayConfirm("2026-12-12", "2026-12-13", 20)).toBe(false);
  });
});
