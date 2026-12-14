import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@sanity/client";
import type { Aktiviteter } from "@/types/aktiviteter";

/**
 * A local copy of the events. Opening a page shows the copy at once; then one small request asks Sanity which events exist
 * and when each was last changed, and only the ones that are new or changed are fetched in full.
 */
export type CachedAktivitet = Aktiviteter & { _updatedAt: string };

// Not the CDN: the question "what exists right now?" should never be answered from a cached response.
const live = createClient({
    projectId: process.env.EXPO_PUBLIC_SANITY_PROJECT_ID!,
    dataset: process.env.EXPO_PUBLIC_SANITY_DATASET!,
    apiVersion: process.env.EXPO_PUBLIC_SANITY_API_VERSION ?? "2024-01-01",
    useCdn: false,
});

const KEY = "aktiviteter-cache-v1";
const MANIFEST = `*[_type == "aktiviteter" && (isRecurring == true || (date >= $from && date <= $to))]{_id, _updatedAt}`;
const DOCS = `*[_type == "aktiviteter" && _id in $ids]{_id, _updatedAt, title, description, date, endTime, isRecurring, recurrence, location, "imageUrl": image.asset->url}`;

let memory: Map<string, CachedAktivitet> | null = null;

async function load() {
    if (memory) return memory;
    try {
        const raw = await AsyncStorage.getItem(KEY);
        memory = new Map(raw ? (JSON.parse(raw) as [string, CachedAktivitet][]) : []);
    } catch {
        memory = new Map();
    }
    return memory;
}

/** What is stored on the phone right now, with no network. */
export async function readCachedAktiviteter(): Promise<CachedAktivitet[]> {
    return [...(await load()).values()];
}

/** Brings the local copy up to date for events from `from` to `to` (plus every repeating event) and returns them. */
export async function syncAktiviteter(from: string, to: string): Promise<CachedAktivitet[]> {
    const cache = await load();
    const manifest = await live.fetch<{ _id: string; _updatedAt: string }[]>(MANIFEST, { from, to });
    const wanted = new Set(manifest.map((m) => m._id));

    // Only what is new here, or has changed since it was stored.
    const stale = manifest.filter((m) => cache.get(m._id)?._updatedAt !== m._updatedAt).map((m) => m._id);
    if (stale.length) {
        const docs = await live.fetch<CachedAktivitet[]>(DOCS, { ids: stale });
        for (const d of docs) cache.set(d._id, d);
    }
    let removed = false;
    for (const id of [...cache.keys()]) {
        if (!wanted.has(id)) { cache.delete(id); removed = true; }
    }
    if (stale.length || removed) AsyncStorage.setItem(KEY, JSON.stringify([...cache])).catch(() => undefined);

    return manifest.map((m) => cache.get(m._id)).filter((d): d is CachedAktivitet => !!d);
}
