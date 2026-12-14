import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Palette } from "@/constants/theme";
import { dateLocale } from "@/lib/i18n";

export type Vessel = {
    lat?: number;
    lon?: number;
    name: string;
    mmsi: number;
    sog?: number | null;
    cog?: number | null;
    msgtime?: string;
};

export const FAST_BOAT_MMSI = 258794000; // Skarstind, the hurtigbåt; every other vessel is the ferry

export const VESSEL_NAMES: Record<number, string> = { 257022700: "Meløytind", 258794000: "Skarstind", 257066700: "OS" };

function titleCase(name: string) {
    return name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

export function VesselDetails({ vessel, isFerry }: { vessel: Vessel; isFerry: boolean }) {
    const speed = vessel.sog ?? 0;
    const moving = speed >= 0.5;
    const updated = vessel.msgtime ? new Date(vessel.msgtime) : null;
    const updatedLabel = updated && !Number.isNaN(updated.getTime())
        ? updated.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Oslo" })
        : "–";
    const stats: { label: string; value: string }[] = [
        { label: "Fart", value: `${speed.toLocaleString(dateLocale(), { maximumFractionDigits: 1 })} kn` },
        { label: "Kurs", value: vessel.cog != null ? `${Math.round(vessel.cog)}°` : "–" },
        { label: "Sist oppdatert", value: updatedLabel },
        { label: "MMSI", value: String(vessel.mmsi) },
    ];

    return (
        <View style={sheet.root}>
            <View style={sheet.header}>
                <Text style={sheet.headerTitle}>{isFerry ? "Bilferje" : "Hurtigbåt"}</Text>
            </View>

            <View style={sheet.hero}>
                <Image source={isFerry ? require("../../assets/meloytind.png") : require("../../assets/skarstind.png")} style={isFerry ? sheet.ferryImg : sheet.fastImg} resizeMode="contain" />
                <Text style={sheet.name}>{VESSEL_NAMES[vessel.mmsi] ?? titleCase(vessel.name)}</Text>
                <View style={[sheet.badge, moving ? sheet.badgeMoving : null]}>
                    <View style={[sheet.badgeDot, moving ? { backgroundColor: "#2E7D4F" } : null]} />
                    <Text style={[sheet.badgeText, moving ? { color: "#2E7D4F" } : null]}>{moving ? "I fart" : "Ligger i ro"}</Text>
                </View>
            </View>

            <View style={sheet.grid}>
                {stats.map((s) => (
                    <View key={s.label} style={sheet.stat}>
                        <Text style={sheet.statLabel}>{s.label}</Text>
                        <Text style={sheet.statValue}>{s.value}</Text>
                    </View>
                ))}
            </View>
            <Text style={sheet.foot}>Posisjon fra AIS via Kystverket / BarentsWatch · oppdateres hvert 30. sekund</Text>
        </View>
    );
}

const sheet = StyleSheet.create({
    root: { paddingHorizontal: 20, paddingBottom: 40 },
    header: { alignItems: "center", paddingTop: 26, paddingBottom: 0 },
    headerTitle: { fontSize: 17, fontWeight: "700" },
    close: { fontSize: 17, fontWeight: "600", color: Palette.accent },
    hero: { alignItems: "center", gap: 10, paddingVertical: 8 },
    ferryImg: { width: 200, height: 161 },
    fastImg: { width: 220, height: 178 },
    name: { fontSize: 30, fontWeight: "800", letterSpacing: -0.7, color: Palette.ink },
    badge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, height: 30, borderRadius: 999, backgroundColor: Palette.inset },
    badgeMoving: { backgroundColor: "#E3F3EA" },
    badgeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Palette.secondary },
    badgeText: { fontSize: 14, fontWeight: "600", color: Palette.secondary },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 20 },
    stat: { width: "48%", flexGrow: 1, padding: 16, borderRadius: 18, borderCurve: "continuous", backgroundColor: Palette.background, gap: 4 },
    statLabel: { fontSize: 13, color: Palette.secondary },
    statValue: { fontSize: 22, fontWeight: "700", color: Palette.ink, fontVariant: ["tabular-nums"] },
    foot: { marginTop: 20, fontSize: 12, color: Palette.secondary, textAlign: "center" },
});

