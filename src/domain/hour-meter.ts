import { sumLiters } from "./money";

/** one fill of one machine, oldest first; `hourMeter` = ชม.การทำงาน / เลขไมล์ written on the slip (often empty) */
export type MeterFill = { liters: number; hourMeter: number | null };

export type MeterRate =
  | { ok: true; start: number; end: number; hours: number; liters: number; perHour: number }
  | { ok: false; reason: "few" | "down" };

/**
 * Liters per working hour of one machine over a period (month-end report).
 *
 * The fuel a machine burnt between two readings is what was put in after the first reading,
 * up to and including the fill at the last reading (a tank is filled to replace what it used).
 * - `before` = the machine's last reading before the period, if any: the period then runs from it,
 *   so every fill of the period up to the last reading counts.
 * - no `before`: the period's first reading is the start and its own fill does not count.
 * Fills after the last reading wait for the next reading. A reading lower than the one before it
 * (meter changed or mistyped) gives no rate: `down`. Fewer than two readings or no hours: `few`.
 */
export function meterRate(before: number | null, fills: MeterFill[]): MeterRate {
  const read = fills.map((f, i) => ({ i, h: f.hourMeter })).filter((x): x is { i: number; h: number } => x.h !== null);
  const marks = before !== null ? [before, ...read.map((x) => x.h)] : read.map((x) => x.h);
  for (let k = 1; k < marks.length; k++) if (marks[k] < marks[k - 1]) return { ok: false, reason: "down" };
  if (read.length === 0 || (before === null && read.length < 2)) return { ok: false, reason: "few" };

  const last = read[read.length - 1];
  const start = before ?? read[0].h;
  const from = before !== null ? 0 : read[0].i + 1;
  const hours = round1(last.h - start);
  if (hours <= 0) return { ok: false, reason: "few" };
  const liters = sumLiters(fills.slice(from, last.i + 1).map((f) => f.liters));
  return { ok: true, start, end: last.h, hours, liters, perHour: Math.round((liters / hours) * 100) / 100 };
}

const round1 = (n: number) => Math.round(n * 10) / 10;
