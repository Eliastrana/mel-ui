import ForwardArrow from "@/components/ui/ForwardArrow";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { Button, Tappable } from "@/components/ui/kit";
import { selectionFeedback } from "@/lib/feedback";
import { useFerryQueue, type QueueLevel } from "@/lib/ferryQueue";
import { countUse } from "@/lib/usage";
import { dateLocale } from "@/lib/i18n";

const LEVELS: Record<QueueLevel, { label: string; color: string; bg: string; bars: number }> = {
    none: { label: "Null kø", color: "#1F7A4A", bg: "#DDF0E4", bars: 0 },
    low: { label: "Lite kø", color: "#1F7A4A", bg: "#DDF0E4", bars: 1 },
    some: { label: "Noe kø", color: "#9A6A12", bg: "#F7E9C8", bars: 2 },
    full: { label: "Mye kø", color: "#A5261E", bg: "#F6D9D5", bars: 3 },
};

const clock = (iso: string) => new Intl.DateTimeFormat(dateLocale(), { timeZone: "Europe/Oslo", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const open = () => { selectionFeedback(); void countUse("selive"); router.push("/live"); };

/**
 * The way into the camera at the ferry quay in Ørnes. With a measurement it is the queue itself ("Null kø", "Lite kø",
 * "Noe kø" or "Mye kø" for the ferry to Meløya) and tapping it opens the camera; without one it is a plain "Se live" button.
 */
export default function QueueBadge({ preview }: { preview?: QueueLevel }) {
    const queue = useFerryQueue(preview);
    if (!queue?.level) {
        return <Button variant="soft" label="Se live" onPress={open} icon={<Glyph sf="video.fill" material="videocam" size={17} color={Palette.accent} />} />;
    }
    const l = LEVELS[queue.level];
    return (
        <Tappable
            accessibilityRole="button"
            accessibilityLabel={`${l.label} ved Ørnes kai mot Meløya${queue.takenAt ? `, kl. ${clock(queue.takenAt)}` : ""}. Se live`}
            onPress={open}
            style={[styles.box, { backgroundColor: l.bg }]}
        >
            <View style={styles.bars}>
                {[1, 2, 3].map((i) => <View key={i} style={[styles.bar, { height: 8 + i * 5, backgroundColor: i <= l.bars ? l.color : "rgba(0,0,0,0.12)" }]} />)}
            </View>
            <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: l.color }]}>{l.label}</Text>
                <View style={styles.direction}>
                    <Text style={styles.sub}>Ørnes</Text>
                    <ForwardArrow size={11} color={Palette.secondary} />
                    <Text style={[styles.sub, styles.destination]} numberOfLines={1}>
                        Meløya{queue.takenAt ? ` · ${clock(queue.takenAt)}` : ""}
                    </Text>
                </View>
            </View>
            <View style={[styles.live, { backgroundColor: l.color }]}>
                <Glyph sf="video.fill" material="videocam" size={15} color="#FFFFFF" />
                <Text style={styles.liveText}>Se live</Text>
            </View>
        </Tappable>
    );
}

const styles = StyleSheet.create({
    box: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 20, borderCurve: "continuous" },
    bars: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: 23 },
    bar: { width: 7, borderRadius: 2 },
    label: { fontSize: 18, fontWeight: "800", letterSpacing: -0.2 },
    direction: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 1 },
    sub: { fontSize: 13, color: Palette.secondary },
    destination: { flexShrink: 1 },
    live: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 9, paddingHorizontal: 13, borderRadius: 999 },
    liveText: { fontSize: 14, fontWeight: "700", color: "#FFFFFF" },
});
