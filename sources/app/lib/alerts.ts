import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebaseClient";
import { useAuth } from "@/components/auth/AuthProvider";
import dayjs from "@/utils/dayjsConfig";
import { expandRecurrences } from "@/utils/expandRecurrences";
import { fetchAktivitetById } from "@/lib/fetchAktivitetById";
import { openAppSettings, registerPushToken, requestNotificationPermission } from "@/lib/push";

/**
 * Alert subscriptions live on the user's own doc (users/{uid}), which the security rules already allow:
 *   alertPrefs:       { carpool: boolean, ferry: boolean, news: boolean, quiz: boolean (on unless false) }
 *   alertEventIds:    string[]                       (queried by the server with array-contains)
 *   alertEvents:      { id, title, at, series? }[]   (one entry per upcoming occurrence; reminders read these)
 *   alertSeries:      { eventId, title }[]           (repeating events followed as a whole: every occurrence is alerted)
 * Cloud Functions in functions/src/alerts.ts read these to decide who gets which push.
 */
export type AlertKey = "carpool" | "ferry" | "news" | "quiz";
export type FollowedEvent = { id: string; title: string; at: string; /** Set for a repeating event: the Sanity id of the whole series. */ series?: string };
export type FollowedSeries = { eventId: string; title: string };
export type AlertState = { prefs: Record<AlertKey, boolean>; events: FollowedEvent[]; series: FollowedSeries[]; ready: boolean };

const EMPTY: AlertState = { prefs: { carpool: false, ferry: false, news: false, quiz: true }, events: [], series: [], ready: false };

/** How far ahead the occurrences of a followed repeating event are filled in. */
const HORIZON_DAYS = 60;

async function occurrencesOf(s: FollowedSeries): Promise<FollowedEvent[]> {
    try {
        const akt = await fetchAktivitetById(s.eventId);
        if (!akt) return [];
        const from = dayjs().tz("Europe/Oslo").startOf("day");
        const start = from.toISOString();
        const end = from.add(HORIZON_DAYS, "day").toISOString();
        return expandRecurrences([akt], start, end).map((o) => ({
            id: `${s.eventId}_${dayjs(o.occurrenceDate).tz("Europe/Oslo").format("YYYY-MM-DD")}`,
            title: s.title,
            at: dayjs(o.occurrenceDate).toISOString(),
            series: s.eventId,
        }));
    } catch {
        return [];
    }
}

const eventIdOf = (occurrenceId: string) => occurrenceId.slice(0, Math.max(0, occurrenceId.lastIndexOf("_"))) || occurrenceId;

/** One write at a time, so a background refill can never overwrite a toggle with stale data. */
let queue: Promise<unknown> = Promise.resolve();
const enqueue = <T,>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn, fn);
    queue = run.catch(() => {});
    return run;
};

type Edit = { series?: (cur: FollowedSeries[]) => FollowedSeries[]; singles?: (cur: FollowedEvent[]) => FollowedEvent[] };

/** Reads fresh, applies the edit, refills the coming dates of every followed series, and writes once. */
function rebuild(uid: string, edit: Edit = {}) {
    return enqueue(async () => {
        const ref = doc(db, "users", uid);
        const data = ((await getDoc(ref)).data() ?? {}) as any;
        let series: FollowedSeries[] = Array.isArray(data.alertSeries) ? data.alertSeries : [];
        let single: FollowedEvent[] = (Array.isArray(data.alertEvents) ? data.alertEvents : []).filter((e: FollowedEvent) => !e.series);
        if (edit.series) series = edit.series(series);
        if (edit.singles) single = edit.singles(single);
        // A followed series already covers its single dates.
        single = single.filter((e) => !series.some((x) => x.eventId === eventIdOf(e.id)));
        const expanded = (await Promise.all(series.map(occurrencesOf))).flat();
        // Firestore rejects `undefined`, so write only the fields that have a value.
        const events = [...single, ...expanded].map((e) => ({ id: e.id, title: e.title, at: e.at, ...(e.series ? { series: e.series } : {}) }));
        await setDoc(ref, { alertSeries: series.map((x) => ({ eventId: x.eventId, title: x.title })), alertEvents: events, alertEventIds: events.map((e) => e.id) }, { merge: true });
    });
}

/** Makes sure this device can receive pushes; explains and offers Settings if the user has said no. */
export async function ensurePush(uid: string, showFailure = true): Promise<boolean> {
    try {
        const res = await requestNotificationPermission();
        if (!res.granted) {
            if (showFailure) Alert.alert("Varsler er slått av", "Slå på varsler for appen i innstillinger for å få denne varslingen.", [
                { text: "Ikke nå", style: "cancel" },
                { text: "Åpne innstillinger", onPress: () => void openAppSettings() },
            ]);
            return false;
        }
        await registerPushToken(uid);
        return true;
    } catch {
        if (showFailure) Alert.alert("Kunne ikke slå på varsler", "Telefonen ble ikke registrert for varsler. Prøv igjen.");
        return false;
    }
}

export function useAlerts() {
    const { user } = useAuth();
    const uid = user?.uid;
    const [state, setState] = useState<AlertState>(EMPTY);

    useEffect(() => {
        if (!uid) { setState(EMPTY); return; }
        return onSnapshot(doc(db, "users", uid), (snap) => {
            const v = (snap.data() ?? {}) as any;
            setState({
                prefs: { carpool: !!v.alertPrefs?.carpool, ferry: !!v.alertPrefs?.ferry, news: !!v.alertPrefs?.news, quiz: v.alertPrefs?.quiz !== false },
                events: Array.isArray(v.alertEvents) ? v.alertEvents : [],
                series: Array.isArray(v.alertSeries) ? v.alertSeries : [],
                ready: true,
            });
        }, () => setState((s) => ({ ...s, ready: true })));
    }, [uid]);

    // Repeating events keep their coming dates filled in as time passes.
    const seriesKey = state.series.map((x) => x.eventId).join("|");
    useEffect(() => {
        if (uid && seriesKey) void rebuild(uid).catch(() => {});
    }, [uid, seriesKey === "" ? "" : "on"]); // eslint-disable-line react-hooks/exhaustive-deps

    const setPref = useCallback(async (key: AlertKey, on: boolean) => {
        if (!uid) return false;
        if (on && !(await ensurePush(uid))) return false;
        await setDoc(doc(db, "users", uid), { alertPrefs: { [key]: on }, pushUpdatedAt: serverTimestamp() }, { merge: true });
        return true;
    }, [uid]);

    const setEvent = useCallback(async (ev: FollowedEvent, on: boolean) => {
        if (!uid) return false;
        if (on && !(await ensurePush(uid))) return false;
        const eventId = ev.series ?? eventIdOf(ev.id);

        if (on && ev.series) {
            // A repeating event is followed as a whole: every date, now and later.
            await rebuild(uid, { series: (cur) => [...cur.filter((x) => x.eventId !== eventId), { eventId, title: ev.title }] });
        } else if (on) {
            await rebuild(uid, { singles: (cur) => [...cur.filter((e) => e.id !== ev.id), ev] });
        } else {
            // Off removes every way this event could be followed: the whole series and any single date of it.
            await rebuild(uid, {
                series: (cur) => cur.filter((x) => x.eventId !== eventId),
                singles: (cur) => cur.filter((e) => e.id !== ev.id && eventIdOf(e.id) !== eventId),
            });
        }
        return true;
    }, [uid]);

    /** Followed either as this single date, or as a whole repeating event. */
    const following = useCallback((id: string, eventId?: string) => state.events.some((e) => e.id === id) || (!!eventId && state.series.some((s) => s.eventId === eventId)), [state.events, state.series]);

    return { ...state, setPref, setEvent, following };
}
