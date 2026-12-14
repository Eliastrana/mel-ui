import { useCallback, useEffect, useState } from "react";
import { AppState, Linking } from "react-native";
import * as Location from "expo-location";

export type LocationStatus = "undetermined" | "granted" | "denied";

export async function getLocationStatus(): Promise<LocationStatus> {
    const p = await Location.getForegroundPermissionsAsync();
    if (p.granted) return "granted";
    return p.status === "undetermined" ? "undetermined" : "denied";
}

/** Asks iOS/Android for "while using" permission; resolves with the resulting status. */
export async function requestLocation(): Promise<LocationStatus> {
    const p = await Location.requestForegroundPermissionsAsync();
    return p.granted ? "granted" : "denied";
}

export const openLocationSettings = () => Linking.openSettings().catch(() => {});

// Quays on both sides of the fjord (from Entur's stop register).
const ISLAND_QUAYS = [{ lat: 66.83106, lon: 13.55474 }]; // Meløysund ferjekai
const MAINLAND_QUAYS = [
    { lat: 66.867569, lon: 13.704043 }, // Ørnes ferjekai
    { lat: 66.806496, lon: 13.588927 }, // Vassdalsvik ferjekai
];

function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
    const r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r;
    const dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
}

const nearest = (p: { lat: number; lon: number }, quays: { lat: number; lon: number }[]) => Math.min(...quays.map((q) => km(p, q)));

/**
 * Which side of the fjord the user is on: "island" when closer to Meløysund ferjekai than to the mainland quays.
 * null until a position is known (or if location is off).
 */
export function useSide(): { side: "island" | "mainland" | null; status: LocationStatus } {
    const [side, setSide] = useState<"island" | "mainland" | null>(null);
    const [status, setStatus] = useState<LocationStatus>("undetermined");

    const load = useCallback(async () => {
        try {
            const s = await getLocationStatus();
            setStatus(s);
            if (s !== "granted") return;
            // A saved fix is fine if it is recent; otherwise ask for a fresh one, since people cross the fjord.
            const pos = (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
            if (!pos) return;
            const here = { lat: pos.coords.latitude, lon: pos.coords.longitude };
            setSide(nearest(here, ISLAND_QUAYS) < nearest(here, MAINLAND_QUAYS) ? "island" : "mainland");
        } catch {
            /* no position: keep the default */
        }
    }, []);

    useEffect(() => {
        void load();
        // Check again each time the app comes back, e.g. after taking the ferry across.
        const sub = AppState.addEventListener("change", (state) => { if (state === "active") void load(); });
        return () => sub.remove();
    }, [load]);
    return { side, status };
}
