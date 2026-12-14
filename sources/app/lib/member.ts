import { useEffect, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "muil-member-v1";
let value = false;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => { listeners.delete(l); };
};

async function load() {
    if (loaded) return;
    loaded = true;
    try { value = (await AsyncStorage.getItem(KEY)) === "1"; } catch { /* default off */ }
    emit();
}

/** «MUIL medlem»: medlemspriser vises først og størst i bookingen. Lagres på telefonen. */
export function useMuilMember(): [boolean, (v: boolean) => void] {
    const v = useSyncExternalStore(subscribe, () => value, () => false);
    useEffect(() => { void load(); }, []);
    const set = (next: boolean) => {
        value = next;
        emit();
        AsyncStorage.setItem(KEY, next ? "1" : "0").catch(() => {});
    };
    return [v, set];
}

/** A price line that applies to MUIL members: «Adresse på Meløya», or «… medlem» (not «ikke medlem»). */
export const isMemberPrice = (label: string) => /adresse på meløya/i.test(label) || /(^|[^a-zæøå])medlem/i.test(label) && !/ikke\s+medlem/i.test(label);
