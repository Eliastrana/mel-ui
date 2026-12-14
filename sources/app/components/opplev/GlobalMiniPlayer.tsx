import React from "react";
import { Platform } from "react-native";
import { useSegments } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MiniPlayer from "@/components/opplev/MiniPlayer";
import { ANDROID_DOCK } from "@/components/navigation/android-dock";
import { usePlayer } from "@/lib/opplev/player";

// Samme avstand som Øyvind-knappen bruker over dokken.
const ABOVE_DOCK = 62;

/**
 * Avspilleren for Opplev Øya ligger nederst på forsiden (over dokken) og på alle Opplev-sider (også stedssiden), så lenge noe spilles.
 * Den skjules på fullskjerm-avspilleren og skanneren.
 */
export default function GlobalMiniPlayer() {
    const insets = useSafeAreaInsets();
    const segments = useSegments() as string[];
    const p = usePlayer();
    if (!p.loc) return null;
    const onHome = segments[0] === "(tabs)" && (segments.length === 1 || segments[1] === "index");
    // Overalt i Opplev Øya, unntatt fullskjerm-avspilleren og skanneren.
    const onOpplev = segments[0] === "opplev" && segments[1] !== "spiller" && segments[1] !== "scan" && segments[1] !== "vandring";
    if (!onHome && !onOpplev) return null;
    // På forsiden ligger den over dokken og slipper plass til den runde Øyvind-knappen til høyre.
    const bottom = insets.bottom + (onHome ? (Platform.OS === "android" ? ANDROID_DOCK.height + ANDROID_DOCK.bottom + 12 : ABOVE_DOCK) : 12);
    return <MiniPlayer bottom={bottom} right={onHome ? 92 : 16} />;
}
