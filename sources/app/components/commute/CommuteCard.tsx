import CommuteDirection from "@/components/commute/CommuteDirection";
import React from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { Button, Tappable } from "@/components/ui/kit";
import AlertScope from "@/components/commute/AlertScope";
import { daysLabel, legsOf, modeOf, useCommute } from "@/lib/commute";

/** Profile card: the user's commute, or an invitation to make one. */
export default function CommuteCard() {
    const { commute, ready, clear, setOnlyMine } = useCommute();
    if (!ready) return null;
    const go = () => router.push("/user/commute");

    if (!commute) {
        return (
            <View style={styles.card}>
                <View style={styles.head}>
                    <View style={styles.icon}><Glyph sf="clock.badge.checkmark.fill" material="schedule" size={22} color={Palette.accent} /></View>
                    <Text style={styles.title}>Lag din pendlerute</Text>
                </View>
                <Text style={styles.body}>Svar på noen raske spørsmål, så får du bare varsler om avgangene du faktisk tar: ferge, hurtigbåt og buss.</Text>
                <Button label="Kom i gang" onPress={go} />
            </View>
        );
    }

    return (
        <View style={styles.card}>
            <View style={styles.head}>
                <View style={styles.icon}><Glyph sf="clock.badge.checkmark.fill" material="schedule" size={22} color={Palette.accent} /></View>
                <Text style={styles.title}>Din pendlerute</Text>
            </View>
            {/* The same layout as the last step of the questionnaire. */}
            <View style={styles.summary}>
                {(["work", "home"] as const).map((trip, ti) => {
                    const legs = legsOf(commute, trip).filter((l) => l.times.length > 0);
                    if (!legs.length) return null;
                    return (
                        <View key={trip} style={{ gap: 12 }}>
                            {ti > 0 ? <View style={styles.divider} /> : null}
                            <Text style={styles.label}>{trip === "work" ? "Til jobb" : "Hjem"}</Text>
                            {legs.map((l) => (
                                <View key={l.routeId} style={{ gap: 2 }}>
                                    <Text style={styles.route}><CommuteDirection id={l.routeId} size={20} color={Palette.ink} /></Text>
                                    <Text style={styles.times}>{modeOf(l.routeId).label}  ·  {[...l.times].sort().join("  ")}</Text>
                                </View>
                            ))}
                        </View>
                    );
                })}
                <View style={styles.divider} />
                <Text style={styles.days}>{daysLabel(commute.legs[0].days)}</Text>
            </View>
            <AlertScope onlyMine={commute.onlyMine !== false} onChange={(v) => void setOnlyMine(v)} />
            <View style={{ flexDirection: "row", gap: 10 }}>
                <Button variant="soft" label="Endre" onPress={go} style={{ flex: 1 }} />
                <Tappable
                    accessibilityRole="button"
                    onPress={() => Alert.alert("Fjerne pendlerute?", "Du får da varsler om alle fergeavganger igjen.", [{ text: "Avbryt", style: "cancel" }, { text: "Fjern", style: "destructive", onPress: () => void clear() }])}
                    style={styles.remove}
                >
                    <Text style={styles.removeText}>Fjern</Text>
                </Tappable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { padding: 18, borderRadius: 22, borderCurve: "continuous", backgroundColor: Palette.surface, gap: 16 },
    head: { flexDirection: "row", alignItems: "center", gap: 12 },
    icon: { width: 42, height: 42, borderRadius: 13, backgroundColor: Palette.accentSoft, alignItems: "center", justifyContent: "center" },
    title: { flex: 1, fontFamily: "Redaction-Bold", fontSize: 28, lineHeight: 31, letterSpacing: -0.4, color: Palette.ink },
    body: { fontSize: 15, lineHeight: 21, color: Palette.secondary },
    label: { fontSize: 14, fontWeight: "700", color: Palette.secondary },
    summary: { gap: 14 },
    route: { fontSize: 20, fontWeight: "700", color: Palette.ink },
    times: { fontSize: 17, fontWeight: "600", color: Palette.accent, fontVariant: ["tabular-nums"] },
    days: { fontSize: 15, color: Palette.secondary },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: Palette.border },
    remove: { height: 50, paddingHorizontal: 22, alignItems: "center", justifyContent: "center" },
    removeText: { fontSize: 17, fontWeight: "600", color: "#B3261E" },
});
