import { useCallback, useEffect, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/components/auth/AuthProvider";

/** Hvor ofte man er på øya. Styrer dockens faner og om pendlerute tilbys. */
export type Visitor = "daily" | "sometimes" | "first";

export const VISITORS: { id: Visitor; label: string; text: string; sf: string; material: string }[] = [
    { id: "daily", label: "Hver dag", text: "Du bor eller pendler hit", sf: "house.fill", material: "home" },
    { id: "sometimes", label: "En gang i blant", text: "Hytte, familie eller besøk", sf: "calendar", material: "event" },
    { id: "first", label: "For første gang", text: "Du er turist på øya", sf: "camera.fill", material: "photo-camera" },
];

const key = (uid: string) => `visitor-v1:${uid}`;
const valid = (v: unknown): v is Visitor => v === "daily" || v === "sometimes" || v === "first";

// Delt mellom alle som bruker hooken, så dock, forside og profil endres samtidig.
const cache = new Map<string, Visitor | null>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export async function readVisitor(uid: string): Promise<Visitor | null> {
    try {
        const v = await AsyncStorage.getItem(key(uid));
        const out = valid(v) ? v : null;
        cache.set(uid, out);
        return out;
    } catch {
        cache.set(uid, null);
        return null;
    }
}

export async function saveVisitor(uid: string, v: Visitor) {
    cache.set(uid, v);
    emit();
    try { await AsyncStorage.setItem(key(uid), v); } catch { /* beholdes i minnet denne økten */ }
}

const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => { listeners.delete(l); };
};

/**
 * `visitor` er null til brukeren har valgt, og `ready` er false til valget er lest fra telefonen.
 * Bruker useSyncExternalStore: appen kjører React Compiler, som ellers ville husket en verdi lest rett fra `cache`.
 */
export function useVisitor() {
    const { user } = useAuth();
    const uid = user?.uid;
    const value = useSyncExternalStore(
        subscribe,
        () => (uid && cache.has(uid) ? (cache.get(uid) ?? "none") : "unread"),
        () => "unread",
    );
    useEffect(() => {
        if (uid && !cache.has(uid)) void readVisitor(uid).then(emit);
    }, [uid]);
    const setVisitor = useCallback((v: Visitor) => (uid ? saveVisitor(uid, v) : Promise.resolve()), [uid]);
    return { visitor: value === "none" || value === "unread" ? null : (value as Visitor), ready: value !== "unread", setVisitor };
}
