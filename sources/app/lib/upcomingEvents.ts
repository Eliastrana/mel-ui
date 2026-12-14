import dayjs from "@/utils/dayjsConfig";
import { readCachedAktiviteter, syncAktiviteter, type CachedAktivitet } from "@/lib/eventCache";
import { expandRecurrences, type ExpandedAktivitet } from "@/utils/expandRecurrences";
import { isOver } from "@/components/calendar/Calendar";

const TZ = "Europe/Oslo";

const window = (recurringDays: number) => {
    const from = dayjs().tz(TZ).startOf("day");
    return { from, oneOffTo: from.add(2, "year"), recurringTo: from.add(recurringDays, "day").endOf("day") };
};

function oneOffFrom(docs: CachedAktivitet[], fromIso: string, toIso: string): ExpandedAktivitet[] {
    return docs
        .filter((a) => !a.isRecurring && a.date >= fromIso && a.date <= toIso)
        .map((a) => ({ ...a, occurrenceDate: new Date(a.date) }) as ExpandedAktivitet)
        .filter((e) => !Number.isNaN(e.occurrenceDate.getTime()) && !isOver(e))
        .sort((a, b) => a.occurrenceDate.getTime() - b.occurrenceDate.getTime());
}

function allFrom(docs: CachedAktivitet[], recurringDays: number): ExpandedAktivitet[] {
    const w = window(recurringDays);
    const oneOff = oneOffFrom(docs, w.from.toISOString(), w.oneOffTo.toISOString());
    const repeating = expandRecurrences(docs.filter((a) => a.isRecurring), w.from.toISOString(), w.recurringTo.toISOString()).filter((e) => !isOver(e));
    return [...oneOff, ...repeating].sort((a, b) => a.occurrenceDate.getTime() - b.occurrenceDate.getTime());
}

/** Upcoming events that do not repeat, from the copy on the phone (null if there is none yet). No network. */
export async function cachedUpcomingOneOff(): Promise<ExpandedAktivitet[] | null> {
    const docs = await readCachedAktiviteter();
    if (!docs.length) return null;
    const w = window(60);
    return oneOffFrom(docs, w.from.toISOString(), w.oneOffTo.toISOString());
}

/** Everything coming up, from the copy on the phone (null if there is none yet). No network. */
export async function cachedAllUpcoming(recurringDays = 60): Promise<ExpandedAktivitet[] | null> {
    const docs = await readCachedAktiviteter();
    return docs.length ? allFrom(docs, recurringDays) : null;
}

/** Upcoming events that do not repeat, soonest first. Only new or changed events are fetched; the rest come from the copy. */
export async function fetchUpcomingOneOff(): Promise<ExpandedAktivitet[]> {
    const w = window(60);
    const docs = await syncAktiviteter(w.from.toISOString(), w.oneOffTo.toISOString());
    return oneOffFrom(docs, w.from.toISOString(), w.oneOffTo.toISOString());
}

/** Everything coming up: the one-off events, plus the next weeks of the repeating ones. */
export async function fetchAllUpcoming(recurringDays = 60): Promise<ExpandedAktivitet[]> {
    const w = window(recurringDays);
    const docs = await syncAktiviteter(w.from.toISOString(), w.oneOffTo.toISOString());
    return allFrom(docs, recurringDays);
}
