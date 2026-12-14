import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import dayjs from "@/utils/dayjsConfig";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { Tappable } from "@/components/ui/kit";
import QrCode from "@/components/tickets/QrCode";
import { setTicketOpen, useMyTickets, useTicketOpen, type Ticket } from "@/lib/tickets";
import { selectionFeedback } from "@/lib/feedback";

const TZ = "Europe/Oslo";

/** The ticket is shown on the front page only on the day of the event (every day of a multi-day event). */
const isToday = (t: Ticket) => {
    const now = dayjs().tz(TZ);
    const start = dayjs(t.startsAt).tz(TZ);
    const end = t.endsAt ? dayjs(t.endsAt).tz(TZ) : start;
    return !now.isBefore(start.startOf("day")) && !now.isAfter(end.endOf("day"));
};

/**
 * Wraps the whole app. The tickets sit behind it; when opened the whole app slides down to reveal them,
 * and a tap (or a swipe up) on the app slides it back up.
 */
export function TicketShell({ children }: { children: React.ReactNode }) {
    const { live: all } = useMyTickets();
    const live = all.filter(isToday);
    const insets = useSafeAreaInsets();
    const { width, height: screenH } = useWindowDimensions();
    const open = useTicketOpen();
    const [h, setH] = useState(640);
    const [page, setPage] = useState(0);
    const p = useRef(new Animated.Value(0)).current;
    const lip = Math.round(screenH * 0.17);
    const travel = Math.min(h, screenH - 150);
    const hasTickets = live.length > 0;

    useEffect(() => {
        Animated.spring(p, { toValue: open && hasTickets ? 1 : 0, useNativeDriver: false, damping: 24, stiffness: 190, mass: 0.9 }).start();
    }, [open, hasTickets, p]);
    useEffect(() => { if (!hasTickets && open) setTicketOpen(false); }, [hasTickets, open]);

    const close = useMemo(() => PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy < -8 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderRelease: (_, g) => { if (g.dy < -30) setTicketOpen(false); },
    }), []);

    const first = live[0];
    const cardW = Math.min(width - 56, 360);
    const shown = open && hasTickets;
    return (
        <View style={{ flex: 1, backgroundColor: Palette.background }}>
            <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={styles.layer}>
                <Tappable accessibilityRole="button" accessibilityLabel={live.length === 1 ? "Vis billetten din" : `Vis ${live.length} billetter`} onPress={() => { selectionFeedback(); setTicketOpen(!open); }} style={{ height: lip, alignSelf: "stretch", justifyContent: "flex-end", paddingHorizontal: 16, paddingBottom: 12 }}>
                    <View style={styles.stub}>
                        <View style={styles.stubQr}>{first ? <QrCode value={`meloya-ticket:${first.code}`} size={46} /> : null}</View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.lipKind}>{live.length === 1 ? "Billett" : `${live.length} billetter`}</Text>
                            <Text style={styles.lipTitle} numberOfLines={1}>{first?.title}</Text>
                        </View>
                        <Glyph sf="chevron.down" material="expand-more" size={16} color={Palette.accent} weight="bold" />
                    </View>
                </Tappable>
                <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))} style={{ width, flexGrow: 0 }}>
                    {live.map((t, i) => <View key={t.id} style={{ width, alignItems: "center" }}><Pass t={t} w={cardW} n={live.length} i={i} onOpen={() => { setTicketOpen(false); router.push({ pathname: "/kalender/[id]/[date]", params: { id: t.eventId, date: t.date } }); }} /></View>)}
                </ScrollView>
                {live.length > 1 ? <View style={styles.dots}>{live.map((t, i) => <View key={t.id} style={[styles.dot, i === page && styles.dotOn]} />)}</View> : null}
            </View>
            <Animated.View style={{ flex: 1, backgroundColor: Palette.background, overflow: "hidden", borderCurve: "continuous", borderTopLeftRadius: hasTickets ? 32 : 0, borderTopRightRadius: hasTickets ? 32 : 0, transform: [{ translateY: hasTickets ? p.interpolate({ inputRange: [0, 1], outputRange: [lip, travel] }) : 0 }] }}>
                <SafeAreaInsetsContext.Provider value={hasTickets ? { ...insets, top: 0 } : insets}>
                {children}
                </SafeAreaInsetsContext.Provider>
                {shown ? (
                    <View {...close.panHandlers} style={StyleSheet.absoluteFill}>
                        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Lukk billetten" onPress={() => setTicketOpen(false)} />
                    </View>
                ) : null}
            </Animated.View>
        </View>
    );
}

export function Pass({ t, w, n, i, onOpen }: { t: Ticket; w: number; n: number; i: number; onOpen: () => void }) {
    const start = dayjs(t.startsAt).tz(TZ);
    const end = t.endsAt ? dayjs(t.endsAt).tz(TZ) : null;
    const date = start.format("dddd D. MMMM").replace(/^./, (c) => c.toUpperCase());
    const time = `${start.format("HH:mm")}${end ? ` – ${end.format("HH:mm")}` : ""}`;
    const qr = Math.min(w - 170, 190);
    return (
        <View style={[styles.pass, { width: w }]}>
            <Tappable accessibilityRole="button" accessibilityLabel={`Åpne arrangementet ${t.title}`} onPress={onOpen} style={styles.top}>
                <View style={styles.topRow}>
                    <Text style={styles.kind}>Billett{n > 1 ? ` ${i + 1} av ${n}` : ""}</Text>
                    <Glyph sf="chevron.right" material="chevron-right" size={15} color={Palette.accent} weight="semibold" />
                </View>
                <Text style={styles.title} numberOfLines={3}>{t.title}</Text>
                <View style={styles.info}>
                    <Info sf="calendar" material="event" text={date} strong />
                    <Info sf="clock" material="schedule" text={time} strong />
                    {t.location ? <Info sf="mappin.and.ellipse" material="place" text={t.location} /> : null}
                </View>
            </Tappable>

            <View style={styles.perf}>
                <View style={[styles.notch, { left: -14 }]} />
                <View style={styles.dash} />
                <View style={[styles.notch, { right: -14 }]} />
            </View>

            <View style={styles.bottom}>
                <View style={styles.qrBox}><QrCode value={`meloya-ticket:${t.code}`} size={qr} /></View>
                <Text style={styles.code} selectable>{t.code.replace(/(.{4})(?=.)/g, "$1 ")}</Text>
                <View style={styles.items}>
                    {t.items.map((it) => <Text key={it.type} style={styles.itemLine}>{it.qty} × {it.type}</Text>)}
                </View>
                <Text style={styles.holder} numberOfLines={1}>{t.holder ? `${t.holder} · ` : ""}{t.price > 0 ? `${t.price} kr` : "Gratis"}</Text>
            </View>
        </View>
    );
}

function Info({ sf, material, text, strong }: { sf: string; material: string; text: string; strong?: boolean }) {
    return (
        <View style={styles.infoRow}>
            <Glyph sf={sf as any} material={material as any} size={17} color={Palette.accent} />
            <Text style={[styles.infoText, strong && styles.infoStrong]} numberOfLines={1}>{text}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    pillWrap: { position: "absolute", left: 16, zIndex: 10 },
    pill: { height: 44, borderRadius: 22, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Palette.accent, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
    pillText: { color: "#fff", fontSize: 16, fontWeight: "700", maxWidth: 140 },
    layer: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center", paddingBottom: 18 },
    stub: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: Palette.accentSoft, borderRadius: 20, borderCurve: "continuous", padding: 8, paddingRight: 16 },
    stubQr: { backgroundColor: "#fff", borderRadius: 12, padding: 5 },
    lip: { alignSelf: "stretch", flexDirection: "row", alignItems: "flex-end", gap: 12, paddingHorizontal: 20, paddingBottom: 14 },
    lipKind: { fontSize: 13, fontWeight: "700", color: Palette.accent, letterSpacing: 0.2 },
    lipTitle: { fontSize: 16, fontWeight: "700", color: Palette.ink },
    pass: { borderRadius: 28, borderCurve: "continuous", overflow: "hidden", backgroundColor: Palette.accentSoft },
    top: { padding: 16, gap: 10 },
    topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    kind: { fontSize: 15, fontWeight: "700", color: Palette.accent },
    title: { fontFamily: "Redaction-Bold", fontSize: 26, lineHeight: 30, color: Palette.ink, letterSpacing: -0.3 },
    info: { backgroundColor: "rgba(255,255,255,0.55)", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
    infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    infoText: { flex: 1, fontSize: 15, color: Palette.ink },
    infoStrong: { fontSize: 17, fontWeight: "700" },
    perf: { height: 28, justifyContent: "center" },
    dash: { marginHorizontal: 22, borderTopWidth: 2, borderStyle: "dashed", borderColor: "rgba(14,107,99,0.35)" },
    notch: { position: "absolute", width: 28, height: 28, borderRadius: 14, backgroundColor: Palette.background },
    bottom: { alignItems: "center", gap: 10, paddingHorizontal: 18, paddingBottom: 14, paddingTop: 2 },
    qrBox: { backgroundColor: "#fff", padding: 10, borderRadius: 20 },
    code: { fontSize: 20, fontWeight: "800", letterSpacing: 2, color: Palette.ink, fontVariant: ["tabular-nums"] },
    items: { alignItems: "center", gap: 2 },
    itemLine: { fontSize: 17, fontWeight: "700", color: Palette.ink },
    holder: { fontSize: 14, color: Palette.secondary },
    dots: { flexDirection: "row", gap: 6, paddingTop: 10 },
    dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Palette.border },
    dotOn: { backgroundColor: Palette.accent },
});
