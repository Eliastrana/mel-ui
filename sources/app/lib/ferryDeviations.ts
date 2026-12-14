import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/chat";
import { useAuth } from "@/components/auth/AuthProvider";

/** One message about the ferry Ørnes–Vassdalsvik–Meløysund–Bolga (route 18-435). Dates are Oslo time without an offset, e.g. "2026-11-29T15:57:31". */
export type FerryDeviation = { id: number; title: string; text: string; created: string; updated: string; until: string };

const call = httpsCallable<unknown, { items: FerryDeviation[] }>(functions, "ferryDeviations", { timeout: 15_000 });
const REFRESH_MS = 5 * 60_000;

/** The messages in force for the ferry (changed timetables, cancellations, notices). Empty when there are none or they cannot be read. */
export function useFerryDeviations(preview?: FerryDeviation[]): FerryDeviation[] {
    const { user } = useAuth();
    const [items, setItems] = useState<FerryDeviation[]>([]);

    useEffect(() => {
        if (__DEV__ && preview) { setItems(preview); return; }
        if (!user) { setItems([]); return; }
        let live = true;
        const load = () => { void call().then((r) => { if (live) setItems(r.data.items ?? []); }).catch(() => {}); };
        load();
        const timer = setInterval(load, REFRESH_MS);
        const sub = AppState.addEventListener("change", (s) => { if (s === "active") load(); });
        return () => { live = false; clearInterval(timer); sub.remove(); };
    }, [user, preview]);

    return items;
}
