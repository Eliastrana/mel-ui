// utils/expandRecurrences.ts
import * as rrule from "rrule";
import type { Aktiviteter } from "@/types/aktiviteter";
import { zoneOffsetMinutes } from "@/utils/dayjsTimezone";

const TZ = "Europe/Oslo";
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

/** Oslo wall-clock time of an instant, written as if it were UTC (so 18:00 in Oslo becomes 18:00Z). */
const toWall = (d: Date) => new Date(d.getTime() + zoneOffsetMinutes(d.getTime(), TZ) * MIN);

/** The real instant for a wall-clock time written as UTC; the inverse of toWall. */
function fromWall(wall: Date): Date {
    const guess = zoneOffsetMinutes(wall.getTime() - 60 * MIN, TZ);
    const offset = zoneOffsetMinutes(wall.getTime() - guess * MIN, TZ);
    return new Date(wall.getTime() - offset * MIN);
}

export interface ExpandedAktivitet extends Aktiviteter {
    occurrenceDate: Date;
}

const weekdayMap: Record<string, rrule.Weekday> = {
    MO: rrule.RRule.MO,
    TU: rrule.RRule.TU,
    WE: rrule.RRule.WE,
    TH: rrule.RRule.TH,
    FR: rrule.RRule.FR,
    SA: rrule.RRule.SA,
    SU: rrule.RRule.SU,

    // norske varianter (hvis dere bruker dem)
    MA: rrule.RRule.MO,
    TI: rrule.RRule.TU,
    ON: rrule.RRule.WE,
    TO: rrule.RRule.TH,
    LA: rrule.RRule.SA,
};

const freqMap: Record<string, rrule.Frequency> = {
    DAILY: rrule.RRule.DAILY,
    WEEKLY: rrule.RRule.WEEKLY,
    MONTHLY: rrule.RRule.MONTHLY,
    YEARLY: rrule.RRule.YEARLY,
};

export function expandRecurrences(
    aktiviteter: Aktiviteter[],
    rangeStartIso: string,
    rangeEndIso: string,
): ExpandedAktivitet[] {
    const expanded: ExpandedAktivitet[] = [];

    const rangeStart = new Date(rangeStartIso);
    const rangeEnd = new Date(rangeEndIso);

    // Hvis range er ugyldig, bare returner tom liste (eller kast feil om du vil)
    if (Number.isNaN(rangeStart.getTime()) || Number.isNaN(rangeEnd.getTime())) {
        console.warn("expandRecurrences: invalid range", { rangeStartIso, rangeEndIso });
        return expanded;
    }

    for (const event of aktiviteter) {
        const baseDate = new Date(event.date);
        if (Number.isNaN(baseDate.getTime())) continue;

        // Ikke-repeterende
        if (!event.isRecurring || !event.recurrence) {
            expanded.push({ ...event, occurrenceDate: baseDate });
            continue;
        }

        const { frequency, interval = 1, count, until, byWeekDay } = event.recurrence;

        const rruleFrequency = freqMap[frequency];
        if (!rruleFrequency) continue;

        const opts: Partial<rrule.Options> = {
            freq: rruleFrequency,
            interval,
            // Repeats are worked out on Oslo wall-clock time, so an event at 18:00 stays at 18:00 across summer and winter time.
            dtstart: toWall(baseDate),
        };

        if (typeof count === "number") opts.count = count;

        if (until) {
            const untilDate = new Date(until);
            if (!Number.isNaN(untilDate.getTime())) opts.until = toWall(untilDate);
        }

        if (byWeekDay?.length) {
            const mapped = byWeekDay
                .map((wd) => weekdayMap[wd])
                .filter(Boolean) as rrule.Weekday[];
            if (mapped.length) opts.byweekday = mapped;
        }

        try {
            const rule = new rrule.RRule(opts as rrule.Options);

            // Kun forekomster innenfor range (widened by a day on both sides, then checked on the real instants)
            const dates = rule.between(new Date(toWall(rangeStart).getTime() - DAY), new Date(toWall(rangeEnd).getTime() + DAY), true);

            for (const wall of dates) {
                const occ = fromWall(wall);
                if (occ < rangeStart || occ > rangeEnd) continue;
                expanded.push({
                    ...event,
                    occurrenceDate: occ,
                });
            }
        } catch (e) {
            console.error(`RRULE feil for ${event._id}`, e);
        }
    }

    return expanded;
}
