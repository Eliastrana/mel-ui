import { useCallback, useEffect, useState } from "react";
import { deleteField, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebaseClient";
import { useAuth } from "@/components/auth/AuthProvider";

import { ensurePush } from "@/lib/alerts";
import { fetchTransportSchedule } from "@/lib/entur";
import { transportDate, transportRoutes, transportTime } from "@/lib/transport";

/**
 * The user's commute lives on users/{uid}.commute and is read by functions/src/alerts.ts:
 *   { legs: { routeId, trip: "work" | "home", days: number[] (1 = Monday ... 7 = Sunday), times: string[] ("HH:mm", Oslo time, as in the timetable) }[] }
 * One leg is one ride (a bus, then the ferry, ...). Someone with a commute only gets alerts for these departures
 * (and ferry alerts for everyone else are unchanged).
 */
export type Trip = "work" | "home";
export type CommuteLeg = { routeId: string; trip?: Trip; days: number[]; times: string[] };
/** `onlyMine` (default true): only alerts for the commute. When false, every ferry departure is alerted too. */
export type Commute = { legs: CommuteLeg[]; onlyMine?: boolean };

export const DAYS = [
    { n: 1, short: "Man", long: "mandag" },
    { n: 2, short: "Tir", long: "tirsdag" },
    { n: 3, short: "Ons", long: "onsdag" },
    { n: 4, short: "Tor", long: "torsdag" },
    { n: 5, short: "Fre", long: "fredag" },
    { n: 6, short: "Lør", long: "lørdag" },
    { n: 7, short: "Søn", long: "søndag" },
] as const;

/** Every route the alerts cover. */
export const allRoutes = transportRoutes;
export const routeById = (id: string) => transportRoutes.find((r) => r.id === id);

export const MODES = {
    ferry: { label: "Ferge", sf: "ferry.fill", material: "directions-boat" },
    boat: { label: "Hurtigbåt", sf: "sailboat.fill", material: "directions-boat" },
    bus: { label: "Buss", sf: "bus.fill", material: "directions-bus" },
} as const;
export const modeOf = (id: string) => MODES[(routeById(id)?.mode ?? "ferry") as keyof typeof MODES];

/** The way back: the route that goes between the same two stops the other way. */
export const returnRoute = (id: string) => {
    const r = routeById(id);
    return r ? transportRoutes.find((x) => x.mode === r.mode && x.fromStop === r.toStop && x.toStop === r.fromStop) : undefined;
};

/** The island's quays are all called "Meløya" in the timetable; to a commuter they are Meløysund. */
export const placeName = (name: string) => (name === "Meløya" ? "Meløysund" : name);
export const routeLabel = (id: string) => {
    const r = routeById(id);
    return r ? `${placeName(r.from)} til ${placeName(r.to)}` : id;
};
/** Rides that can follow this one: they start where it ends, and are not just the same stretch back. */
export const continuations = (id: string) => {
    const r = routeById(id);
    return r ? transportRoutes.filter((x) => placeName(x.from) === placeName(r.to) && placeName(x.to) !== placeName(r.from)) : [];
};

export const daysLabel = (days: number[]) => {
    const d = [...days].sort((a, b) => a - b);
    if (d.join() === "1,2,3,4,5") return "Hverdager";
    if (d.join() === "1,2,3,4,5,6,7") return "Hver dag";
    return d.map((n) => DAYS[n - 1].short).join(", ");
};

/** The legs of one trip; commutes saved before `trip` existed were [to work, home]. */
export const legsOf = (c: Commute, trip: Trip) => c.legs.filter((l, i) => (l.trip ?? (i === 0 ? "work" : "home")) === trip);

export function useCommute() {
    const { user } = useAuth();
    const uid = user?.uid;
    const [commute, setCommute] = useState<Commute | null>(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        if (!uid) { setCommute(null); setReady(false); return; }
        return onSnapshot(doc(db, "users", uid), (snap) => {
            const c = (snap.data() as any)?.commute;
            setCommute(Array.isArray(c?.legs) && c.legs.length ? { legs: c.legs, onlyMine: c.onlyMine !== false } : null);
            setReady(true);
        }, () => setReady(true));
    }, [uid]);

    /** Saves the commute and makes sure ferry alerts are switched on, since they are what carries it. */
    const save = useCallback(async (value: Commute) => {
        if (!uid) return false;
        await setDoc(doc(db, "users", uid), { commute: { legs: value.legs, ...(value.onlyMine !== undefined ? { onlyMine: value.onlyMine } : {}), updatedAt: serverTimestamp() }, alertPrefs: { ferry: true }, pushUpdatedAt: serverTimestamp() }, { merge: true });
        void ensurePush(uid, false);
        return true;
    }, [uid]);

    const clear = useCallback(async () => {
        if (!uid) return;
        await setDoc(doc(db, "users", uid), { commute: deleteField() }, { merge: true });
    }, [uid]);

    /** Alerts only for the commute (true) or for all ferry departures as well (false). */
    const setOnlyMine = useCallback(async (onlyMine: boolean) => {
        if (!uid) return;
        await setDoc(doc(db, "users", uid), { commute: { onlyMine } }, { merge: true });
    }, [uid]);

    return { commute, ready, save, clear, setOnlyMine };
}

/** Departure times (HH:mm) of a ferry route on a weekday, taken from the real timetable. */
export type Timetable = Record<string, Record<number, string[]>>;

const weekdayOf = (iso: string) => {
    const d = new Date(`${transportDate(iso)}T12:00:00Z`).getUTCDay();
    return d === 0 ? 7 : d;
};

export async function fetchTimetable(): Promise<Timetable> {
    const schedule = await fetchTransportSchedule(7);
    const table: Timetable = {};
    for (const route of transportRoutes) {
        const byDay: Record<number, Set<string>> = {};
        for (const dep of schedule.routes[route.id] ?? []) {
            if (dep.cancelled) continue;
            const day = weekdayOf(dep.aimedDepartureTime);
            (byDay[day] ??= new Set()).add(transportTime(dep.aimedDepartureTime).replace(".", ":"));
        }
        table[route.id] = Object.fromEntries(Object.entries(byDay).map(([d, s]) => [d, [...s].sort()]));
    }
    return table;
}
