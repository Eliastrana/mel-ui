import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Palette } from "@/constants/theme";
import { dateLocale } from "@/lib/i18n";

/** Local-time YYYY-MM-DD (toISOString is UTC and can land on the wrong day). */
export function ymd(d: Date) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function initialsFromName(name: string) {
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? "U") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function formatWhen(date: string, time: string) {
    try {
        const [y, m, d] = date.split("-").map(Number);
        const [hh, mm] = time.split(":").map(Number);
        const dt = new Date(y, (m ?? 1) - 1, d, hh ?? 0, mm ?? 0);
        const s = dt.toLocaleString(dateLocale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
        return s.charAt(0).toUpperCase() + s.slice(1);
    } catch {
        return `${date} kl. ${time}`;
    }
}

export function Avatar({ name, photo, size = 36 }: { name: string; photo?: string | null; size?: number }) {
    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: Palette.accentSoft }}>
            {photo ? (
                <Image source={{ uri: photo }} style={{ width: "100%", height: "100%" }} />
            ) : (
                <View style={styles.fallback}><Text style={[styles.initials, { fontSize: size * 0.36 }]}>{initialsFromName(name)}</Text></View>
            )}
        </View>
    );
}

export function Pill({ children, tone = "green" }: { children: React.ReactNode; tone?: "green" | "amber" | "red" | "gray" | "neutral" }) {
    const t = {
        green: ["#E3F3EA", "#1F6B45"], amber: ["#F6E9CF", "#8A5A12"], red: ["#F9E1E0", "#A32A24"], gray: [Palette.inset, Palette.secondary], neutral: ["rgba(255,255,255,0.9)", Palette.ink],
    }[tone];
    return (
        <View style={[styles.pill, { backgroundColor: t[0] }]}><Text style={[styles.pillText, { color: t[1] }]}>{children}</Text></View>
    );
}

const styles = StyleSheet.create({
    fallback: { flex: 1, alignItems: "center", justifyContent: "center" },
    initials: { fontWeight: "700", color: Palette.accent },
    pill: { paddingHorizontal: 10, height: 26, borderRadius: 999, justifyContent: "center" },
    pillText: { fontSize: 13, fontWeight: "600" },
});
