/**
 * Which day the route page plans by default (pure: the caller passes the Bangkok day and hour).
 *
 * The store admin plans the next day in the afternoon / evening and only adds to today in the morning
 * (production, 1–14 Dec 2026: every stop added from 15:00 on was for the next day, every same-day stop
 * before 11:00). The page used to open on today at every hour, so on 13 Dec at 20:18 eight stops meant
 * for the 14th went into the 13th and the driver's phone showed them missing the next morning.
 */
import { addDays } from "./iso-date";

/** from this Bangkok hour on, /routes opens on tomorrow and adding to today must be confirmed */
export const PLAN_NEXT_DAY_FROM_HOUR = 12;

const afternoon = (hour: number) => hour >= PLAN_NEXT_DAY_FROM_HOUR;

/** the day /routes shows when no day is asked for: today in the morning, tomorrow from noon */
export function defaultRouteDay(today: string, hour: number): string {
  return afternoon(hour) ? addDays(today, 1) : today;
}

/** adding to today's route in the afternoon is most likely a stop meant for tomorrow: ask first */
export function needsTodayConfirm(date: string, today: string, hour: number): boolean {
  return date === today && afternoon(hour);
}
