import ForwardArrow from "@/components/ui/ForwardArrow";
import QueueBadge from "@/components/ferga/QueueBadge";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import type { QueueLevel } from "@/lib/ferryQueue";
import { Palette } from "@/constants/theme";
import { fetchTransportSchedule } from "@/lib/entur";
import { departureIsUpcoming } from "@/lib/ferryDepartures";
import { transportRoutes, transportTime, type Departure, type TransportMode, type TransportSchedule } from "@/lib/transport";
import { Button, Tappable } from "@/components/ui/kit";
import { selectionFeedback } from "@/lib/feedback";
import { useSide } from "@/lib/location";
import ModePager from "@/components/ferga/ModePager";

const MODES: { value: TransportMode; label: string }[] = [
    { value: "boat", label: "Hurtigbåt" },
    { value: "ferry", label: "Ferga" },
    { value: "bus", label: "Buss" },
];

const REFRESH_MS = 60_000;

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
    return (
        <View style={styles.segmented} accessibilityRole="tablist">
            {options.map((o) => {
                const active = o.value === value;
                return (
                    <Tappable key={o.value} haptic={false} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => { selectionFeedback(); onChange(o.value); }} style={[styles.segment, active && styles.segmentActive]}>
                        <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{o.label}</Text>
                    </Tappable>
                );
            })}
        </View>
    );
}

type Direction = "from" | "to";
const DIRECTIONS: { value: Direction; label: string }[] = [
    { value: "from", label: "Fra Meløya" },
    { value: "to", label: "Til Meløya" },
];
const ISLAND_STOPS = new Set(["Meløya", "Meløygården"]);

function minutesUntil(iso: string, now: number) {
    return Math.round((Date.parse(iso) - now) / 60_000);
}

function untilLabel(min: number) {
    if (min <= 0) return "nå";
    if (min < 60) return `om ${min} min`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m ? `om ${h} t ${m} min` : `om ${h} t`;
}

function RouteCard({ from, to, departures, today, tomorrow, now }: { from: string; to: string; departures: Departure[]; today: string; tomorrow: string; now: number }) {
    const todays = departures.filter((d) => dateOf(d) === today);
    const upcoming = todays.filter((d) => departureIsUpcoming(d, now));
    const next = upcoming[0];
    const firstTomorrow = departures.find((d) => dateOf(d) === tomorrow && !d.cancelled);
    const notes = [...new Set(todays.flatMap((d) => d.notices))].slice(0, 2);

    return (
        <View style={styles.card}>
            <Text style={styles.routeTitle}>{from} <ForwardArrow size={16} color={Palette.ink} /> {to}</Text>

            {next ? (
                <View style={styles.nextRow}>
                    <Text style={styles.nextTime}>{transportTime(next.expectedDepartureTime)}</Text>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.nextUntil}>{untilLabel(minutesUntil(next.expectedDepartureTime, now))}</Text>
                        {next.realtime ? <Text style={styles.live}>● Sanntid{transportTime(next.aimedDepartureTime) !== transportTime(next.expectedDepartureTime) ? ` · opprinnelig ${transportTime(next.aimedDepartureTime)}` : ""}</Text> : null}
                    </View>
                </View>
            ) : (
                <Text style={styles.none}>Ingen flere avganger i dag{firstTomorrow ? `. Første i morgen: ${transportTime(firstTomorrow.expectedDepartureTime)}` : "."}</Text>
            )}

            {todays.length ? (
                <View style={styles.times}>
                    {todays.map((d) => {
                        const past = Date.parse(d.expectedDepartureTime) <= now;
                        return (
                            <View key={d.id} style={[styles.time, past && styles.timePast, d.cancelled && styles.timeCancelled, d === next && styles.timeNext]}>
                                <Text style={[styles.timeText, past && styles.timeTextPast, d.cancelled && { textDecorationLine: "line-through", color: "#9B2C2C" }, d === next && { color: Palette.onAccent }]}>
                                    {transportTime(d.expectedDepartureTime)}{d.requestStop ? " *" : ""}
                                </Text>
                            </View>
                        );
                    })}
                </View>
            ) : null}

            {next && firstTomorrow ? <Text style={styles.tomorrow}>I morgen fra {transportTime(firstTomorrow.expectedDepartureTime)}</Text> : null}
            {notes.map((n) => <Text key={n} style={styles.note}>{n}</Text>)}
        </View>
    );
}

const dateOf = (d: Departure) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Oslo" }).format(new Date(d.expectedDepartureTime));

export default function KommunikasjonSheet({ mode, onModeChange, onOpenOverview }: { mode: TransportMode; onModeChange: (mode: TransportMode) => void; onOpenOverview?: (mode: TransportMode) => void }) {
    const setMode = onModeChange;
    const [direction, setDirection] = useState<Direction>("from");
    const { queue: queuePreview } = useLocalSearchParams<{ queue?: QueueLevel }>(); // development only: ?queue=none|low|some|full
    const touchedDirection = useRef(false);
    const { side } = useSide();

    // On the island you want to leave it; on the mainland side you want to come over. A manual choice stands until
    // the user turns up on the other side of the fjord.
    const lastSide = useRef(side);
    useEffect(() => {
        if (!side) return;
        const crossed = lastSide.current !== null && lastSide.current !== side;
        lastSide.current = side;
        if (touchedDirection.current && !crossed) return;
        touchedDirection.current = false;
        setDirection(side === "island" ? "from" : "to");
    }, [side]);
    const [schedule, setSchedule] = useState<TransportSchedule | null>(null);
    const [error, setError] = useState(false);
    const [now, setNow] = useState(Date.now());

    const load = useCallback(async () => {
        try {
            setError(false);
            setSchedule(await fetchTransportSchedule());
        } catch {
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
        const id = setInterval(() => { setNow(Date.now()); load(); }, REFRESH_MS);
        return () => clearInterval(id);
    }, [load]);

    const routesFor = (m: TransportMode) => transportRoutes.filter((r) => r.mode === m && ISLAND_STOPS.has(r.from) === (direction === "from"));

    return (
        <View style={styles.wrap}>
            <View style={styles.head}>
                <Segmented options={MODES} value={mode} onChange={setMode} />
                <Segmented options={DIRECTIONS} value={direction} onChange={(d) => { touchedDirection.current = true; setDirection(d); }} />
            </View>

            {!schedule && !error ? (
                <ActivityIndicator color={Palette.accent} style={{ marginTop: 32 }} />
            ) : !schedule && error ? (
                <View style={styles.errorBox}>
                    <Text style={styles.errorText}>Kunne ikke hente rutetider akkurat nå.</Text>
                    <Button label="Prøv igjen" variant="soft" onPress={load} />
                </View>
            ) : schedule ? (
                // Swipe sideways to change service; the pages follow the finger.
                <ModePager
                    mode={mode}
                    onModeChange={setMode}
                    renderPage={(m) => (
                        <View style={styles.page}>
                            {/* A road camera by the quay in Ørnes: shows how it looks there right now. */}
                            {m === "ferry" ? <QueueBadge preview={__DEV__ ? queuePreview : undefined} /> : null}
                            {routesFor(m).map((r) => (
                                <RouteCard key={r.id} from={r.from} to={r.to} departures={schedule.routes[r.id] ?? []} today={schedule.today} tomorrow={schedule.tomorrow} now={now} />
                            ))}
                            <Button variant="soft" label="Full oversikt · 3 dager frem" onPress={() => { selectionFeedback(); onOpenOverview?.(m); }} />

                            <Text style={styles.footer}>
                                Sanntidsdata fra Entur · oppdatert {transportTime(schedule.fetchedAt)}{error ? " (kunne ikke oppdatere)" : ""}
                                {"\n"}* Går kun ved bestilling / på forespørsel
                            </Text>
                        </View>
                    )}
                />
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { paddingTop: 4, paddingBottom: 140, gap: 10 },
    head: { paddingHorizontal: 20, gap: 10 },
    page: { paddingHorizontal: 20, gap: 10 },
    segmented: { flexDirection: "row", padding: 2, borderRadius: 999, backgroundColor: Palette.inset },
    segment: { flex: 1, height: 28, borderRadius: 999, alignItems: "center", justifyContent: "center" },
    segmentActive: { backgroundColor: Palette.surface, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
    segmentText: { fontSize: 13, fontWeight: "600", color: Palette.secondary },
    segmentTextActive: { color: Palette.ink },

    alertCard: { marginTop: 4, borderRadius: 18, borderCurve: "continuous", backgroundColor: Palette.surface, overflow: "hidden" },
    card: { padding: 16, borderRadius: 22, borderCurve: "continuous", backgroundColor: Palette.surface, gap: 12 },
    routeTitle: { fontSize: 16, fontWeight: "700", color: Palette.ink },
    nextRow: { flexDirection: "row", alignItems: "center", gap: 14 },
    nextTime: { fontSize: 40, fontWeight: "800", letterSpacing: -1.2, color: Palette.accent },
    nextUntil: { fontSize: 17, fontWeight: "600", color: Palette.ink },
    live: { fontSize: 13, color: "#2E7D4F", marginTop: 2 },
    none: { fontSize: 15, color: Palette.secondary },
    times: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    time: { paddingHorizontal: 12, height: 34, borderRadius: 999, justifyContent: "center", backgroundColor: Palette.accentSoft },
    timePast: { backgroundColor: Palette.inset },
    timeCancelled: { backgroundColor: "#FBE4E4" },
    timeNext: { backgroundColor: Palette.accent },
    timeText: { fontSize: 15, fontWeight: "600", color: Palette.accent },
    timeTextPast: { color: Palette.secondary, textDecorationLine: "line-through" },
    tomorrow: { fontSize: 13, color: Palette.secondary },
    note: { fontSize: 13, color: Palette.warm },
    errorBox: { alignItems: "center", gap: 12, paddingVertical: 24, paddingHorizontal: 20 },
    errorText: { fontSize: 15, color: Palette.secondary },
    footer: { fontSize: 12, lineHeight: 17, color: Palette.secondary, textAlign: "center", marginTop: 6 },
});
