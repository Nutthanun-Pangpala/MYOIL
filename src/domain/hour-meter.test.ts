import { describe, expect, it } from "vitest";
import { meterRate } from "./hour-meter";

describe("meterRate", () => {
  it("no earlier reading: from the first reading to the last, the first fill does not count", () => {
    const r = meterRate(null, [
      { liters: 36, hourMeter: 54649 },
      { liters: 40, hourMeter: 54659 },
      { liters: 44, hourMeter: 54670 },
    ]);
    expect(r).toEqual({ ok: true, start: 54649, end: 54670, hours: 21, liters: 84, perHour: 4 });
  });

  it("with the last reading before the period, every fill up to the last reading counts", () => {
    const r = meterRate(54640, [
      { liters: 36, hourMeter: 54649 },
      { liters: 40, hourMeter: 54659 },
    ]);
    expect(r).toEqual({ ok: true, start: 54640, end: 54659, hours: 19, liters: 76, perHour: 4 });
  });

  it("fills without a reading in between count; after the last reading they wait", () => {
    const r = meterRate(null, [
      { liters: 30, hourMeter: 100 },
      { liters: 20, hourMeter: null },
      { liters: 30, hourMeter: 110 },
      { liters: 99, hourMeter: null },
    ]);
    expect(r).toMatchObject({ ok: true, hours: 10, liters: 50, perHour: 5 });
  });

  it("one reading, none, or no hours gone by: no rate", () => {
    expect(meterRate(null, [{ liters: 30, hourMeter: 100 }])).toEqual({ ok: false, reason: "few" });
    expect(meterRate(null, [{ liters: 30, hourMeter: null }])).toEqual({ ok: false, reason: "few" });
    expect(meterRate(100, [{ liters: 30, hourMeter: null }])).toEqual({ ok: false, reason: "few" });
    expect(meterRate(100, [{ liters: 30, hourMeter: 100 }])).toEqual({ ok: false, reason: "few" });
  });

  it("a reading lower than the one before gives no rate", () => {
    expect(meterRate(null, [{ liters: 30, hourMeter: 200 }, { liters: 30, hourMeter: 150 }])).toEqual({ ok: false, reason: "down" });
    expect(meterRate(300, [{ liters: 30, hourMeter: 200 }])).toEqual({ ok: false, reason: "down" });
  });

  it("decimal hours and a rate rounded to 2 places", () => {
    expect(meterRate(null, [{ liters: 10, hourMeter: 10.5 }, { liters: 10, hourMeter: 13.5 }])).toMatchObject({ ok: true, hours: 3, perHour: 3.33 });
  });
});
