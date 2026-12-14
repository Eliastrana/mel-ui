import { useEffect } from "react";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCommute } from "@/lib/commute";
import { useVisitor } from "@/lib/visitor";

const KEY = "commuteAdvertShownAt";
/** Once it has been shown, it stays away this long (unless the commute is made, in which case it never comes). */
const QUIET_MS = 7 * 24 * 60 * 60 * 1000;
let shownThisSession = false;

/** On the frontpage: offers to make a commute to signed-in people who are on the island every day and have none yet, at most once a week. */
export function useCommuteAdvert() {
    const { user } = useAuth();
    const { commute, ready } = useCommute();
    const { visitor } = useVisitor();

    useEffect(() => {
        if (!user || !ready || commute || shownThisSession || visitor !== "daily") return;
        let cancelled = false;
        const timer = setTimeout(async () => {
            let last = 0;
            try { last = Number(await AsyncStorage.getItem(KEY)) || 0; } catch { /* storage unavailable: just show it */ }
            if (cancelled || Date.now() - last < QUIET_MS) return;
            shownThisSession = true;
            try { await AsyncStorage.setItem(KEY, String(Date.now())); } catch { /* ignore */ }
            router.push("/pendler-intro");
        }, 1800);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [user, ready, commute, visitor]);
}
