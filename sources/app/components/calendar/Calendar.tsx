import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeIn, FadeOut, LinearTransition, runOnJS } from "react-native-reanimated";

import dayjs from "@/utils/dayjsConfig";
import { fetchAktiviteter } from "@/utils/fetchAktiviteter";
import { expandRecurrences, type ExpandedAktivitet } from "@/utils/expandRecurrences";
import { Palette } from "@/constants/theme";
import { Tappable, cardShadow } from "@/components/ui/kit";
import Glyph from "@/components/ui/Glyph";
import { selectionFeedback } from "@/lib/feedback";

const WEEKDAYS = ["man", "tir", "ons", "tor", "fre", "lør", "søn"];
const TZ = "Europe/Oslo";
const dayKey = (d: Date | dayjs.Dayjs) => dayjs(d).tz(TZ).format("YYYY-MM-DD");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const monthKey = (d: dayjs.Dayjs) => d.format("YYYY-MM");

type EventsByDay = Record<string, ExpandedAktivitet[]>;

/** Month data is cached, and the neighbouring months are prefetched, so paging never waits on the network. */
const monthCache = new Map<string, { at: number; data: EventsByDay }>();
/** A month fetched longer ago than this is fetched again, so changes made in Sanity show up without restarting the app. */
const CACHE_TTL_MS = 2 * 60 * 1000;

/** Forget all fetched months; the next render fetches fresh data. Called on pull-to-refresh. */
export function clearCalendarCache() {
    monthCache.clear();
}

async function loadMonth(month: dayjs.Dayjs): Promise<EventsByDay> {
    const key = monthKey(month);
    const hit = monthCache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;
    const start = month.startOf("month").toISOString();
    const end = month.endOf("month").toISOString();
    const events = expandRecurrences(await fetchAktiviteter(start, end), start, end);
    const byDay: EventsByDay = {};
    for (const e of events) (byDay[dayKey(e.occurrenceDate)] ??= []).push(e);
    for (const list of Object.values(byDay)) list.sort((a, b) => a.occurrenceDate.getTime() - b.occurrenceDate.getTime());
    monthCache.set(key, { at: Date.now(), data: byDay });
    return byDay;
}

const DayCell = memo(function DayCell({ day, count, selected, today, onPress }: { day: number; count: number; selected: boolean; today: boolean; onPress: (day: number) => void }) {
    return (
        <View style={styles.cellWrap}>
            <Tappable
                haptic={false}
                accessibilityRole="button"
                accessibilityLabel={`${day}. ${count ? `${count} aktiviteter` : "ingen aktiviteter"}`}
                accessibilityState={{ selected }}
                onPress={() => onPress(day)}
                style={[styles.cell, selected && styles.cellSelected]}
            >
                <Text style={[styles.cellText, today && !selected && styles.cellTextToday, selected && styles.cellTextSelected]}>{day}</Text>
                <View style={[styles.dot, !count && { opacity: 0 }, selected && { backgroundColor: "#fff" }]} />
            </Tappable>
        </View>
    );
});

const openEvent = (e: ExpandedAktivitet) =>
    router.push({ pathname: "/kalender/[id]/[date]", params: { id: String(e._id).replace(/^drafts\./, ""), date: dayKey(e.occurrenceDate) } });

/** When an occurrence ends: its end time on the same day, or the start when there is none. */
export function occurrenceEnd(e: ExpandedAktivitet) {
    const start = dayjs(e.occurrenceDate).tz(TZ);
    if (!e.endTime) return start;
    const end = dayjs(e.endTime).tz(TZ);
    const same = start.hour(end.hour()).minute(end.minute()).second(0);
    return same.isBefore(start) ? start : same;
}

/** True once the occurrence is over. */
export function isOver(e: ExpandedAktivitet, now = dayjs().tz(TZ)) {
    return occurrenceEnd(e).isBefore(now);
}

/** "Om 3 timer", "I morgen", "Om 5 dager" ... or "Pågår nå" once it has started. */
export function untilLabel(e: ExpandedAktivitet, now = dayjs().tz(TZ)) {
    const start = dayjs(e.occurrenceDate).tz(TZ);
    const mins = start.diff(now, "minute");
    if (mins <= 0) return "Pågår nå";
    if (mins < 60) return `Om ${mins} min`;
    const days = start.startOf("day").diff(now.startOf("day"), "day");
    if (days === 0) { const h = Math.round(mins / 60); return `Om ${h} ${h === 1 ? "time" : "timer"}`; }
    if (days === 1) return "I morgen";
    return `Om ${days} dager`;
}

/** Card list of events, shared by the calendar and the frontpage sections. `countdown` adds how long until each starts. */
export function EventsList({ events, showDate = false, countdown = false, flat = false, going }: { events: ExpandedAktivitet[]; showDate?: boolean; countdown?: boolean; flat?: boolean; going?: Set<string> }) {
    const now = dayjs().tz(TZ);
    return (
        <Animated.View layout={LinearTransition} style={flat ? undefined : [styles.list, cardShadow]}>
            {events.map((e, i) => {
                // Only today's events that have already finished are marked; other days are left as they are.
                const over = dayjs(e.occurrenceDate).tz(TZ).isSame(now, "day") && isOver(e, now);
                return (
                <Animated.View key={`${e._id}-${e.occurrenceDate.getTime()}`} entering={FadeIn.duration(180)} layout={LinearTransition}>
                    <Tappable accessibilityRole="button" accessibilityLabel={e.title} onPress={() => openEvent(e)} style={[styles.row, flat && styles.rowFlat, i > 0 && styles.rowBorder, over && styles.rowOver]}>
                        <View style={styles.time}>
                            {showDate ? <Text style={styles.timeDate}>{dayjs(e.occurrenceDate).tz(TZ).format("D. MMM")}</Text> : null}
                            <Text style={styles.timeText}>{dayjs(e.occurrenceDate).tz(TZ).format("HH:mm")}</Text>
                            {e.endTime ? <Text style={styles.timeEnd}>{dayjs(e.endTime).tz(TZ).format("HH:mm")}</Text> : null}
                        </View>
                        <View style={styles.bar} />
                        <View style={{ flex: 1, gap: 2 }}>
                            <Text style={styles.title} numberOfLines={2}>{e.title}</Text>
                            {going?.has(`${String(e._id).replace(/^drafts\./, "")}_${dayKey(e.occurrenceDate)}`.replaceAll("/", "_")) ? (
                                <View style={styles.goingPill}><Glyph sf="checkmark.circle.fill" material="check-circle" size={13} color={Palette.accent} /><Text style={styles.goingText}>Påmeldt</Text></View>
                            ) : null}
                            {countdown && !over ? <Text style={styles.meta}>{untilLabel(e, now)}</Text> : null}
                            {over ? <Text style={styles.over}>Ferdig</Text> : e.location ? <Text style={styles.meta} numberOfLines={1}>{e.location}</Text> : null}
                        </View>
                        {e.imageUrl ? <Image source={{ uri: e.imageUrl }} style={styles.thumb} contentFit="cover" /> : null}
                    </Tappable>
                </Animated.View>
                );
            })}
        </Animated.View>
    );
}

export default function Calendar() {
    const [month, setMonth] = useState(() => dayjs().tz(TZ).startOf("month"));
    const [selected, setSelected] = useState(() => dayjs().tz(TZ).startOf("day"));
    const [data, setData] = useState<EventsByDay>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const direction = useRef(1);
    // Kortet vokser og krymper fritt, men et usynlig fyll under det holder siden like høy. Da klemmer ikke scrollen
    // seg tilbake når kortet blir lavere, og datoene står stille på skjermen.
    const [cardH, setCardH] = useState(0);
    const [cardMax, setCardMax] = useState(0);

    useEffect(() => {
        let live = true;
        const cached = monthCache.get(monthKey(month));
        if (cached) { setData(cached.data); setLoading(false); } else setLoading(true);
        setError(false);
        loadMonth(month)
            .then((d) => { if (live) { setData(d); setLoading(false); } })
            .catch(() => { if (live) { setError(true); setLoading(false); } });
        // Warm the neighbours quietly.
        loadMonth(month.add(1, "month")).catch(() => {});
        loadMonth(month.subtract(1, "month")).catch(() => {});
        return () => { live = false; };
    }, [month]);

    const go = useCallback((delta: number) => {
        selectionFeedback();
        direction.current = delta;
        setMonth((m) => m.add(delta, "month"));
        setSelected((s) => s.add(delta, "month").startOf("month"));
    }, []);

    const goToday = useCallback(() => {
        selectionFeedback();
        const today = dayjs().tz(TZ).startOf("day");
        direction.current = today.isAfter(month) ? 1 : -1;
        setMonth(today.startOf("month"));
        setSelected(today);
    }, [month]);

    const pan = useMemo(
        () => Gesture.Pan().activeOffsetX([-24, 24]).failOffsetY([-16, 16]).onEnd((e) => {
            if (Math.abs(e.translationX) > 50 || Math.abs(e.velocityX) > 600) runOnJS(go)(e.translationX < 0 ? 1 : -1);
        }),
        [go],
    );

    const onDay = useCallback((d: number) => { selectionFeedback(); setSelected(month.date(d)); }, [month]);

    const lead = (month.day() + 6) % 7; // Monday first
    const cells = useMemo(() => {
        const out: (number | null)[] = Array(lead).fill(null);
        for (let d = 1; d <= month.daysInMonth(); d++) out.push(d);
        return out;
    }, [lead, month]);

    const today = dayjs().tz(TZ);
    const selectedEvents = data[dayKey(selected.toDate())] ?? [];
    const isCurrentMonth = month.isSame(today, "month");


    return (
        <View>
        <View style={[styles.card, cardShadow]} onLayout={(e) => { const h = Math.ceil(e.nativeEvent.layout.height); setCardH(h); setCardMax((m) => Math.max(m, h)); }}>
            <View>
                <View style={styles.header}>
                    <Text style={styles.monthTitle} accessibilityRole="header">{month.format("MMMM")} <Text style={styles.year}>{month.format("YYYY")}</Text></Text>
                    <View style={styles.headerActions}>
                        {!isCurrentMonth ? <Tappable haptic={false} accessibilityRole="button" onPress={goToday} hitSlop={8}><Text style={styles.today}>I dag</Text></Tappable> : null}
                        <Tappable haptic={false} accessibilityRole="button" accessibilityLabel="Forrige måned" onPress={() => go(-1)} style={styles.chev} hitSlop={6}><Glyph sf="chevron.left" material="chevron-left" size={18} color={Palette.accent} /></Tappable>
                        <Tappable haptic={false} accessibilityRole="button" accessibilityLabel="Neste måned" onPress={() => go(1)} style={styles.chev} hitSlop={6}><Glyph sf="chevron.right" material="chevron-right" size={18} color={Palette.accent} /></Tappable>
                    </View>
                </View>

                <View style={styles.weekdays}>
                    {WEEKDAYS.map((w) => <Text key={w} style={styles.weekday}>{w}</Text>)}
                </View>

                <GestureDetector gesture={pan}>
                    <Animated.View key={monthKey(month)} entering={FadeIn.duration(160)} exiting={FadeOut.duration(80)} style={[styles.grid, loading && { opacity: 0.55 }]}>
                        {cells.map((d, i) =>
                            d === null ? (
                                <View key={`e${i}`} style={styles.cellWrap} />
                            ) : (
                                <DayCell
                                    key={d}
                                    day={d}
                                    count={data[dayKey(month.date(d).toDate())]?.length ?? 0}
                                    selected={selected.date() === d && selected.isSame(month, "month")}
                                    today={isCurrentMonth && today.date() === d}
                                    onPress={onDay}
                                />
                            ),
                        )}
                    </Animated.View>
                </GestureDetector>
            </View>

            {/* Samme kort: dagen som er valgt (i dag til å begynne med) ligger rett under kalenderen. */}
            <View style={styles.dayWrap}>
                <Text style={styles.dayTitle}>{selected.isSame(today, "day") ? "I dag" : cap(selected.format("dddd D. MMMM"))}</Text>
                {loading && !selectedEvents.length ? (
                    <ActivityIndicator color={Palette.accent} style={{ paddingVertical: 20 }} />
                ) : error ? (
                    <Text style={styles.muted}>Kunne ikke laste aktiviteter.</Text>
                ) : selectedEvents.length === 0 ? (
                    <Text style={styles.muted}>Ingen aktiviteter denne dagen.</Text>
                ) : (
                    <EventsList events={selectedEvents} flat />
                )}
            </View>
        </View>
        <View pointerEvents="none" style={{ height: Math.max(0, cardMax - cardH) }} />
        </View>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: Palette.surface, borderRadius: 24, borderCurve: "continuous", padding: 16 },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
    monthTitle: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5, color: Palette.ink, textTransform: "capitalize" },
    year: { color: Palette.secondary, fontWeight: "500" },
    headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
    today: { fontSize: 15, fontWeight: "600", color: Palette.accent, marginRight: 4 },
    chev: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: Palette.accentSoft },

    weekdays: { flexDirection: "row", marginBottom: 4 },
    weekday: { flex: 1, textAlign: "center", fontSize: 12, fontWeight: "600", color: Palette.secondary },
    grid: { flexDirection: "row", flexWrap: "wrap" },
    cellWrap: { width: `${100 / 7}%`, aspectRatio: 1, padding: 2 },
    cell: { flex: 1, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingBottom: 4 },
    cellSelected: { backgroundColor: Palette.accent },
    cellText: { fontSize: 17, fontWeight: "500", color: Palette.ink },
    cellTextToday: { color: Palette.accent, fontWeight: "800" },
    cellTextSelected: { color: "#fff", fontWeight: "700" },
    dot: { position: "absolute", bottom: 7, width: 5, height: 5, borderRadius: 3, backgroundColor: Palette.accent },

    dayWrap: { marginTop: 14, paddingTop: 14, gap: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border },
    dayTitle: { fontSize: 18, fontWeight: "700", color: Palette.ink },
    muted: { color: Palette.secondary, fontSize: 15, paddingVertical: 4 },
    list: { backgroundColor: Palette.surface, borderRadius: 24, borderCurve: "continuous", overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
    goingPill: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: 8, height: 22, borderRadius: 11, backgroundColor: Palette.accentSoft },
    goingText: { fontSize: 12, fontWeight: "700", color: Palette.accent },
    rowFlat: { paddingHorizontal: 0 },
    rowOver: { opacity: 0.5 },
    over: { fontSize: 13, fontWeight: "700", color: Palette.secondary },
    rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border },
    time: { width: 52 },
    timeDate: { fontSize: 12, fontWeight: "700", color: Palette.accent, textTransform: "capitalize" },
    timeText: { fontSize: 15, fontWeight: "700", color: Palette.ink },
    timeEnd: { fontSize: 12, color: Palette.secondary },
    bar: { width: 3, alignSelf: "stretch", borderRadius: 2, backgroundColor: Palette.accent },
    title: { fontSize: 16, fontWeight: "600", color: Palette.ink },
    meta: { fontSize: 13, color: Palette.secondary },
    thumb: { width: 48, height: 48, borderRadius: 12 },
});
