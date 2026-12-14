import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebaseClient";

// Same Firestore documents the website reads and writes, so "seen" lists and view counts stay in sync.

const API_BASE_URL = "https://www.meloya.no";
const seen = new Set<string>();

export async function markNewsSeen(uid: string, { slug, title, excerpt = null }: { slug: string; title: string; excerpt?: string | null }) {
    const s = slug.trim();
    if (!uid || !s) return;
    await setDoc(
        doc(db, "users", uid, "seenNews", s),
        { slug: s, title: title.trim() || "Nyhet", excerpt: excerpt?.trim() || null, seenAt: serverTimestamp() },
        { merge: true },
    );
}

export type SeenEventPayload = {
    occurrenceId: string;
    eventId: string;
    date: string;
    title: string;
    description?: string | null;
    location?: string | null;
    occurrenceDate: string;
};

export async function markEventSeen(uid: string, p: SeenEventPayload) {
    const occurrenceId = p.occurrenceId.trim();
    if (!uid || !occurrenceId) return;
    await setDoc(
        doc(db, "users", uid, "seenEvents", occurrenceId),
        {
            occurrenceId,
            eventId: p.eventId.trim(),
            date: p.date.trim(),
            title: p.title.trim() || "Arrangement",
            description: p.description?.trim() || null,
            location: p.location?.trim() || null,
            occurrenceDate: p.occurrenceDate,
            seenAt: serverTimestamp(),
        },
        { merge: true },
    );
}

/** Live view count from `viewCounters/{id}`. */
export function subscribeViewCount(counterId: string, cb: (n: number) => void) {
    return onSnapshot(doc(db, "viewCounters", counterId), (snap) => {
        const c = snap.data()?.count;
        cb(typeof c === "number" ? c : 0);
    }, () => cb(0));
}

/** Increments counters through the website's API, at most once per counter per app session. */
export async function incrementViews(counters: string[], dedupeKey: string) {
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    try {
        await fetch(`${API_BASE_URL}/api/views`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ counters }),
        });
    } catch {
        seen.delete(dedupeKey);
    }
}

/** Fire-and-forget "seen" write, once per session. */
export function markSeenOnce(key: string, write: () => Promise<void>) {
    if (seen.has(key)) return;
    seen.add(key);
    write().catch(() => seen.delete(key));
}
