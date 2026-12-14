import ForwardArrow from "@/components/ui/ForwardArrow";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import dayjs from "@/utils/dayjsConfig";
import { Palette } from "@/constants/theme";
import { fetchTransportSchedule } from "@/lib/entur";
import { transportRoutes, transportTime, type Departure, type TransportMode, type TransportSchedule } from "@/lib/transport";
import { Segmented } from "@/components/ferga/KommunikasjonSheet";
import { Button } from "@/components/ui/kit";
import ModePager from "@/components/ferga/ModePager";

const DAYS_AHEAD = 4; // today and the three days after it
const MODES: { value: TransportMode; label: string }[] = [
    { value: "boat", label: "Hurtigbåt" },
    { value: "ferry", label: "Ferga" },
    { value: "bus", label: "Buss" },
];

const dateOf = (d: Departure) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Oslo" }).format(new Date(d.expectedDepartureTime));

function dayTitle(day: string, today: string) {
    const diff = dayjs.tz(day, "Europe/Oslo").diff(dayjs.tz(today, "Europe/Oslo"), "day");
    if (diff === 0) return "I dag";
    if (diff === 1) return "I morgen";
    const s = dayjs.tz(day, "Europe/Oslo").format("dddd D. MMMM");
    return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Native sheet: every departure for the chosen service, day by day, today and three days ahead. */
export default function FerryOverview({ mode, onModeChange }: { mode: TransportMode; onModeChange: (mode: TransportMode) => void }) {
    const [schedule, setSchedule] = useState<TransportSchedule | null>(null);
    const [error, setError] = useState(false);

    const load = useCallback(async () => {
        setError(false);
        try { setSchedule(await fetchTransportSchedule(DAYS_AHEAD)); } catch { setError(true); }
    }, []);
    useEffect(() => { void load(); }, [load]);


    const routesFor = (m: TransportMode) => transportRoutes.filter((r) => r.mode === m);

    // One page per service, side by side: swiping sideways changes service and the pages follow the finger.
    const page = (m: TransportMode, schedule: TransportSchedule) => (
        <View style={styles.page}>
            {schedule.days.map((day) => (
                <View key={day} style={{ gap: 8 }}>
                    <Text style={styles.dayTitle}>{dayTitle(day, schedule.today)}</Text>
                    <View style={styles.card}>
                        {routesFor(m).map((r, i) => {
                            const list = (schedule.routes[r.id] ?? []).filter((d) => dateOf(d) === day);
                            return (
                                <View key={r.id} style={[styles.route, i > 0 && styles.border]}>
                                    <Text style={styles.routeTitle}>{r.from} <ForwardArrow size={16} color={Palette.ink} /> {r.to}</Text>
                                    {list.length ? (
                                        <View style={styles.chips}>
                                            {list.map((d) => {
                                                const past = Date.parse(d.expectedDepartureTime) <= Date.now();
                                                const delayed = transportTime(d.aimedDepartureTime) !== transportTime(d.expectedDepartureTime);
                                                return (
                                                    <View key={d.id} style={[styles.chip, past && styles.chipPast, d.cancelled && styles.chipCancelled]}>
                                                        <Text style={[styles.chipText, past && styles.chipTextPast, d.cancelled && styles.chipTextCancelled]}>
                                                            {transportTime(d.expectedDepartureTime)}{d.requestStop ? " *" : ""}{delayed && !d.cancelled ? " ⏱" : ""}
                                                        </Text>
                                                    </View>
                                                );
                                            })}
                                        </View>
                                    ) : (
                                        <Text style={styles.muted}>Ingen avganger</Text>
                                    )}
                                </View>
                            );
                        })}
                    </View>
                </View>
            ))}

            <Text style={styles.footer}>Sanntidsdata fra Entur · * går kun ved bestilling · ⏱ forsinket</Text>
        </View>
    );

    return (
        <View style={styles.content}>
            <View style={styles.head2}>
                <Segmented options={MODES} value={mode} onChange={onModeChange} />
            </View>

            {!schedule && !error ? <ActivityIndicator color={Palette.accent} style={{ marginTop: 32 }} /> : null}
            {error && !schedule ? (
                <View style={styles.center}>
                    <Text style={styles.muted}>Kunne ikke hente rutetider akkurat nå.</Text>
                    <Button label="Prøv igjen" variant="soft" onPress={load} />
                </View>
            ) : null}

            {schedule ? <ModePager mode={mode} onModeChange={onModeChange} renderPage={(m) => page(m, schedule)} /> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    content: { paddingBottom: 140, gap: 16 },
    head2: { paddingHorizontal: 20 },
    page: { paddingHorizontal: 20, gap: 16 },
    head: { flexDirection: "row", alignItems: "center", gap: 4, marginLeft: -8 },
    title: { fontSize: 28, fontWeight: "800", letterSpacing: -0.7, color: Palette.ink },
    center: { alignItems: "center", gap: 12, paddingVertical: 24 },
    muted: { fontSize: 15, color: Palette.secondary },
    dayTitle: { fontSize: 18, fontWeight: "700", color: Palette.ink, marginLeft: 4 },
    card: { borderRadius: 22, borderCurve: "continuous", backgroundColor: Palette.surface, overflow: "hidden" },
    route: { padding: 16, gap: 10 },
    border: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border },
    routeTitle: { fontSize: 16, fontWeight: "700", color: Palette.ink },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: { paddingHorizontal: 12, height: 34, borderRadius: 17, justifyContent: "center", backgroundColor: Palette.accentSoft },
    chipPast: { backgroundColor: Palette.inset },
    chipCancelled: { backgroundColor: "#FBE4E4" },
    chipText: { fontSize: 15, fontWeight: "600", color: Palette.accent },
    chipTextPast: { color: Palette.secondary, textDecorationLine: "line-through" },
    chipTextCancelled: { color: "#9B2C2C", textDecorationLine: "line-through" },
    footer: { fontSize: 12, lineHeight: 17, color: Palette.secondary, textAlign: "center" },
});
