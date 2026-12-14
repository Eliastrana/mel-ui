import { useEffect, useMemo, useState } from "react";
import dayjs from "@/utils/dayjsConfig";
import { expandRecurrences, type ExpandedAktivitet } from "@/utils/expandRecurrences";
import { fetchAktivitetById } from "@/lib/fetchAktivitetById";
import { subscribeMyRSVPs, type MyRSVP } from "@/lib/userActivity";
import { useAuth } from "@/components/auth/AuthProvider";
import { isOver } from "@/components/calendar/Calendar";

const TZ = "Europe/Oslo";

/** `{eventId}_{YYYY-MM-DD}` -> parts. */
function parseOccurrence(id: string) {
    const i = id.lastIndexOf("_");
    const date = id.slice(i + 1);
    return i > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { eventId: id.slice(0, i), date } : null;
}

/** The id the sign-ups are stored under for one occurrence of an event. */
export const occurrenceIdOf = (e: ExpandedAktivitet) =>
    `${String(e._id).replace(/^drafts\./, "")}_${dayjs(e.occurrenceDate).tz(TZ).format("YYYY-MM-DD")}`.replaceAll("/", "_");

/**
 * What the signed-in user has signed up for: `going` is every occurrence id (to mark events in lists), `events` the upcoming
 * ones with time, place and picture, soonest first.
 */
export function useMyEvents() {
    const { user } = useAuth();
    const [rsvps, setRsvps] = useState<MyRSVP[] | null>(null);
    const [events, setEvents] = useState<ExpandedAktivitet[]>([]);

    useEffect(() => {
        if (!user) { setRsvps([]); return; }
        return subscribeMyRSVPs(user.uid, setRsvps);
    }, [user]);

    const key = (rsvps ?? []).map((r) => r.occurrenceId).sort().join("|");
    const going = useMemo(() => new Set((rsvps ?? []).map((r) => r.occurrenceId)), [key]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        let live = true;
        const today = dayjs().tz(TZ).format("YYYY-MM-DD");
        const upcoming = (rsvps ?? []).map((r) => parseOccurrence(r.occurrenceId)).filter((p): p is { eventId: string; date: string } => !!p && p.date >= today);
        Promise.all(
            upcoming.map(async ({ eventId, date }) => {
                try {
                    const akt = await fetchAktivitetById(eventId);
                    if (!akt) return null;
                    const day = dayjs.tz(date, TZ);
                    const occ = expandRecurrences([akt], day.startOf("day").toISOString(), day.endOf("day").toISOString())
                        .find((o) => dayjs(o.occurrenceDate).tz(TZ).format("YYYY-MM-DD") === date);
                    return occ ?? null;
                } catch {
                    return null;
                }
            }),
        ).then((list) => {
            if (!live) return;
            setEvents((list.filter(Boolean) as ExpandedAktivitet[]).filter((o) => !isOver(o)).sort((a, b) => a.occurrenceDate.getTime() - b.occurrenceDate.getTime()));
        });
        return () => { live = false; };
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

    return { going, events };
}
