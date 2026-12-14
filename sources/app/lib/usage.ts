import AsyncStorage from "@react-native-async-storage/async-storage";
import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/chat";

/** Counts how often a few things are used (see `functions/src/usage.ts`). Never in the way: failures are ignored. */
type Key = "ferga" | "selive";

const call = httpsCallable<{ key: Key }, { ok: boolean }>(functions, "countUse", { timeout: 15_000 });
// Flipping back and forth between tabs is one visit, not five.
const AGAIN_AFTER_MS = 60_000;
const counted: Partial<Record<Key, number>> = {};

// An earlier version gave each phone an id for this. Clear it away.
void AsyncStorage.removeItem("usage.device").catch(() => {});

export async function countUse(key: Key) {
    // Development would otherwise show up in the numbers.
    if (__DEV__ || Date.now() - (counted[key] ?? 0) < AGAIN_AFTER_MS) return;
    counted[key] = Date.now();
    try {
        await call({ key });
    } catch {
        delete counted[key];
    }
}
