import dayjs from "@/utils/dayjsConfig";

/** The repeat rule of an event, in the same shape as `recurrence` on the Sanity `aktiviteter` document. */
export type Frequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
export type Recurrence = {
    frequency: Frequency;
    interval: number;
    count?: number;
    /** ISO timestamp; the last day the event can happen. */
    until?: string;
    byWeekDay?: string[];
};

export const FREQUENCIES: { id: Frequency; label: string; unit: [string, string] }[] = [
    { id: "DAILY", label: "Daglig", unit: ["dag", "dager"] },
    { id: "WEEKLY", label: "Ukentlig", unit: ["uke", "uker"] },
    { id: "MONTHLY", label: "Månedlig", unit: ["måned", "måneder"] },
    { id: "YEARLY", label: "Årlig", unit: ["år", "år"] },
];

export const WEEKDAYS: { id: string; label: string; long: string }[] = [
    { id: "MO", label: "Man", long: "mandag" },
    { id: "TU", label: "Tir", long: "tirsdag" },
    { id: "WE", label: "Ons", long: "onsdag" },
    { id: "TH", label: "Tor", long: "torsdag" },
    { id: "FR", label: "Fre", long: "fredag" },
    { id: "SA", label: "Lør", long: "lørdag" },
    { id: "SU", label: "Søn", long: "søndag" },
];

/** The weekday code (MO..SU) of a date. */
export const weekdayOf = (d: Date) => WEEKDAYS[(d.getDay() + 6) % 7].id;

/** Plain sentence for a rule, e.g. "Hver 2. uke på mandag og onsdag, 10 ganger". */
export function describeRecurrence(r: Recurrence): string {
    const f = FREQUENCIES.find((x) => x.id === r.frequency);
    if (!f) return "Gjentas";
    const every = r.interval > 1 ? `Hver ${r.interval}. ${f.unit[0]}` : { DAILY: "Hver dag", WEEKLY: "Hver uke", MONTHLY: "Hver måned", YEARLY: "Hvert år" }[r.frequency];
    const days = r.frequency === "WEEKLY" && r.byWeekDay?.length ? ` på ${r.byWeekDay.map((d) => WEEKDAYS.find((w) => w.id === d)?.long ?? d).join(", ").replace(/, ([^,]*)$/, " og $1")}` : "";
    const end = r.count ? `, ${r.count} ganger` : r.until ? `, til ${dayjs(r.until).format("D. MMM YYYY")}` : "";
    return `${every}${days}${end}`;
}

/** Clean a rule from the form into what is stored (drops what does not apply). */
export function cleanRecurrence(r: Recurrence): Recurrence {
    const out: Recurrence = { frequency: r.frequency, interval: Math.max(1, Math.min(99, Math.round(r.interval || 1))) };
    if (r.frequency === "WEEKLY" && r.byWeekDay?.length) out.byWeekDay = r.byWeekDay;
    if (r.count && r.count > 0) out.count = Math.min(999, Math.round(r.count));
    else if (r.until) out.until = r.until;
    return out;
}
