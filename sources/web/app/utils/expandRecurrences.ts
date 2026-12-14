// utils/expandRecurrences.ts

import * as rrule from "rrule";
import { Aktiviteter } from "@/types/aktiviteter";

const TZ = "Europe/Oslo";
const MIN = 60 * 1000;

const wallFormat = new Intl.DateTimeFormat("en-US", {
  hour12: false,
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Minutes Oslo is ahead of UTC at this instant (60 in winter, 120 in summer). */
function osloOffsetMinutes(timestamp: number): number {
  const f: Record<string, number> = {};
  for (const p of wallFormat.formatToParts(new Date(timestamp))) {
    if (p.type !== "literal") f[p.type] = parseInt(p.value, 10);
  }
  const hour = f.hour === 24 ? 0 : f.hour;
  const asUtc = Date.UTC(f.year, f.month - 1, f.day, hour, f.minute, f.second);
  return (asUtc - (timestamp - (timestamp % 1000))) / MIN;
}

/** Oslo wall-clock time of an instant, written as if it were UTC (18:00 in Oslo becomes 18:00Z). */
const toWall = (d: Date) => new Date(d.getTime() + osloOffsetMinutes(d.getTime()) * MIN);

/** The real instant for a wall-clock time written as UTC; the inverse of toWall. */
function fromWall(wall: Date): Date {
  const guess = osloOffsetMinutes(wall.getTime() - 60 * MIN);
  const offset = osloOffsetMinutes(wall.getTime() - guess * MIN);
  return new Date(wall.getTime() - offset * MIN);
}

export interface ExpandedAktivitet extends Aktiviteter {
  occurrenceDate: Date; // the actual date/time for one occurrence
}

const YEAR = 365 * 24 * 60 * MIN;

/**
 * Repeats are only worked out inside a window (default: three years back and ahead). A rule without count or until has no
 * end, and `rule.all()` on it would build millions of dates and freeze the page.
 */
export function expandRecurrences(
  aktiviteter: Aktiviteter[],
  window?: { from: Date; to: Date },
): ExpandedAktivitet[] {
  const from = window?.from ?? new Date(Date.now() - 3 * YEAR);
  const to = window?.to ?? new Date(Date.now() + 3 * YEAR);
  const expandedEvents: ExpandedAktivitet[] = [];

  // Map 'MO', 'TU', etc. to rrule constants
  const weekdayMap: Record<string, rrule.Weekday> = {
    MO: rrule.RRule.MO,
    TU: rrule.RRule.TU,
    WE: rrule.RRule.WE,
    TH: rrule.RRule.TH,
    FR: rrule.RRule.FR,
    SA: rrule.RRule.SA,
    SU: rrule.RRule.SU,
    MA: rrule.RRule.MO,
    TI: rrule.RRule.TU,
    ON: rrule.RRule.WE,
    TO: rrule.RRule.TH,
    LA: rrule.RRule.SA,
  };

  for (const event of aktiviteter) {
    if (event.isRecurring && event.recurrence) {
      const {
        frequency,
        interval = 1,
        count,
        until,
        byWeekDay,
      } = event.recurrence;

      // Convert frequency string to rrule
      const freqMap: Record<string, rrule.Frequency> = {
        DAILY: rrule.RRule.DAILY,
        WEEKLY: rrule.RRule.WEEKLY,
        MONTHLY: rrule.RRule.MONTHLY,
        YEARLY: rrule.RRule.YEARLY,
      };

      const rruleFrequency = freqMap[frequency];
      if (!rruleFrequency) {
        console.warn(`Unknown frequency: ${frequency}`);
        // Skip if invalid
        continue;
      }

      // Build rrule options
      const ruleOptions: Partial<rrule.Options> = {
        freq: rruleFrequency,
        interval,
        // Repeats are worked out on Oslo wall-clock time, so an event at 18:00 stays at 18:00 in summer and winter time.
        dtstart: toWall(new Date(event.date)),
      };

      if (count) {
        ruleOptions.count = count;
      }
      if (until) {
        ruleOptions.until = toWall(new Date(until));
      }

      if (byWeekDay && byWeekDay.length > 0) {
        const mappedDays = byWeekDay.map((wd) => {
          if (!weekdayMap[wd]) {
            throw new Error(`Invalid weekday: ${wd}`);
          }
          return weekdayMap[wd];
        });
        ruleOptions.byweekday = mappedDays;
      }

      // Expand all occurrences
      try {
        const rule = new rrule.RRule(ruleOptions as rrule.Options);
        const allDates = rule.between(toWall(from), toWall(to), true);
        allDates.forEach((wall) => {
          expandedEvents.push({
            ...event,
            occurrenceDate: fromWall(wall),
          });
        });
      } catch (error) {
        console.error(`Failed to build RRULE for event ${event._id}:`, error);
      }
    } else {
      // Non-recurring: just push one occurrence
      expandedEvents.push({
        ...event,
        occurrenceDate: new Date(event.date),
      });
    }
  }

  return expandedEvents;
}
