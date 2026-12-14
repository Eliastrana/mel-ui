import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/chat";
import { useAuth } from "@/components/auth/AuthProvider";

export type QueueLevel = "none" | "low" | "some" | "full";
export type FerryQueue = { level: QueueLevel | null; takenAt: string | null };

const call = httpsCallable<unknown, FerryQueue>(functions, "ferryQueue", { timeout: 15_000 });
const REFRESH_MS = 60_000;

/**
 * How full the queue for the ferry to Meløya is at Ørnes, read from the camera by the server. `level` is null until the
 * server has been told the measurement can be trusted, and then nothing is shown. In development a level can be forced
 * (`preview`) to see how it looks.
 */
export function useFerryQueue(preview?: QueueLevel): FerryQueue | null {
    const { user } = useAuth();
    const [queue, setQueue] = useState<FerryQueue | null>(null);

    useEffect(() => {
        if (__DEV__ && preview) { setQueue({ level: preview, takenAt: new Date().toISOString() }); return; }
        if (!user) { setQueue(null); return; }
        let live = true;
        const load = () => { void call().then((r) => { if (live) setQueue(r.data); }).catch(() => { if (live) setQueue(null); }); };
        load();
        const timer = setInterval(load, REFRESH_MS);
        const sub = AppState.addEventListener("change", (s) => { if (s === "active") load(); });
        return () => { live = false; clearInterval(timer); sub.remove(); };
    }, [user, preview]);

    return queue;
}
