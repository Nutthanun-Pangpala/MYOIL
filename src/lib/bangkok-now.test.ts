import { describe, expect, it } from "vitest";
import { bangkokNow } from "./bangkok-now";

describe("bangkokNow", () => {
  it("uses Bangkok, not the server's zone", () => {
    // 13:18 UTC on 13 Dec = 20:18 in Bangkok (the evening the stops went to the wrong day)
    expect(bangkokNow(new Date("2026-12-13T13:18:00Z"))).toEqual({ today: "2026-12-13", hour: 20 });
    // 17:30 UTC on the 30th is already 00:30 on 1 December in Bangkok
    expect(bangkokNow(new Date("2026-11-30T17:30:00Z"))).toEqual({ today: "2026-12-01", hour: 0 });
  });
});
