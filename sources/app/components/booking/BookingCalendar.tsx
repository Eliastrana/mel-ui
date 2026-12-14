import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Palette } from "@/constants/theme";
import dayjs from "@/utils/dayjsConfig";
import Glyph from "@/components/ui/Glyph";
import { Tappable } from "@/components/ui/kit";

const TZ = "Europe/Oslo";
const BUSY = "#c0392b";
const BUSY_BG = "#f6e3e1";
const MINE = "#b7791f";
const MINE_BG = "#f8ecd0";
const WEEK = ["ma", "ti", "on", "to", "fr", "lø", "sø"];

type Props = {
    busy: Set<string>;
    /** Days the signed-in user already asked for (waiting for a yes). */
    mine?: Set<string>;
    start?: string | null;
    end?: string | null;
    onPick: (day: string) => void;
    /** The month to show first, as YYYY-MM (or any YYYY-MM-DD in it). Defaults to this month. */
    initialMonth?: string;
};

/** A month grid. Booked days are red and cannot be picked; a range is picked with two taps. */
export default function BookingCalendar({ busy, mine, start, end, onPick, initialMonth }: Props) {
    const [month, setMonth] = useState(() => (initialMonth ? dayjs.tz(`${initialMonth.slice(0, 7)}-01`, TZ) : dayjs().tz(TZ)).startOf("month"));
    const today = dayjs().tz(TZ).format("YYYY-MM-DD");

    const cells = useMemo(() => {
        const lead = (month.day() + 6) % 7; // Monday first
        const n = month.daysInMonth();
        return [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => month.date(i + 1).format("YYYY-MM-DD"))] as (string | null)[];
    }, [month]);

    const inRange = (d: string) => !!start && !!end && d >= start && d <= end;

    return (
        <View style={styles.card}>
            <View style={styles.head}>
                <Tappable accessibilityRole="button" accessibilityLabel="Forrige måned" hitSlop={10} onPress={() => setMonth((m) => m.subtract(1, "month"))} style={styles.nav}>
                    <Glyph sf="chevron.left" material="chevron-left" size={18} color={Palette.accent} weight="semibold" />
                </Tappable>
                <Text style={styles.month} accessibilityRole="header">{month.format("MMMM YYYY").replace(/^./, (c) => c.toUpperCase())}</Text>
                <Tappable accessibilityRole="button" accessibilityLabel="Neste måned" hitSlop={10} onPress={() => setMonth((m) => m.add(1, "month"))} style={styles.nav}>
                    <Glyph sf="chevron.right" material="chevron-right" size={18} color={Palette.accent} weight="semibold" />
                </Tappable>
            </View>
            <View style={styles.row}>
                {WEEK.map((w) => <Text key={w} style={styles.weekday}>{w}</Text>)}
            </View>
            <View style={styles.grid}>
                {cells.map((d, i) => {
                    if (!d) return <View key={`e${i}`} style={styles.cell} />;
                    const isBusy = busy.has(d);
                    const isMine = !!mine?.has(d) && !isBusy;
                    const past = d < today;
                    const picked = d === start || d === end;
                    const ranged = inRange(d);
                    return (
                        <View key={d} style={styles.cell}>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`${dayjs(d).format("dddd D. MMMM")}${isBusy ? ", opptatt" : ""}`}
                                accessibilityState={{ disabled: isBusy || past, selected: picked }}
                                disabled={isBusy || past}
                                onPress={() => onPick(d)}
                                style={[styles.day, isBusy && { backgroundColor: BUSY_BG }, isMine && { backgroundColor: MINE_BG }, ranged && { backgroundColor: Palette.accentSoft }, picked && { backgroundColor: Palette.accent }]}
                            >
                                <Text style={[styles.dayText, past && { color: Palette.secondary, opacity: 0.5 }, isBusy && { color: BUSY, fontWeight: "700" }, isMine && { color: MINE, fontWeight: "700" }, ranged && !picked && { color: Palette.accent, fontWeight: "700" }, picked && { color: Palette.onAccent, fontWeight: "800" }, d === today && !picked && { textDecorationLine: "underline" }]}>{Number(d.slice(8))}</Text>
                            </Pressable>
                        </View>
                    );
                })}
            </View>
            <View style={styles.legend}>
                <Legend color={BUSY_BG} border={BUSY} label="Opptatt" />
                <Legend color={MINE_BG} border={MINE} label="Din forespørsel" />
                <Legend color={Palette.accent} border={Palette.accent} label="Valgt" />
            </View>
        </View>
    );
}

function Legend({ color, border, label }: { color: string; border: string; label: string }) {
    return (
        <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: color, borderColor: border }]} />
            <Text style={styles.legendText}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: Palette.surface, borderRadius: 24, padding: 14, gap: 8 },
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    nav: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
    month: { fontSize: 18, fontWeight: "700", color: Palette.ink },
    row: { flexDirection: "row" },
    weekday: { flex: 1, textAlign: "center", fontSize: 12, fontWeight: "700", color: Palette.secondary },
    grid: { flexDirection: "row", flexWrap: "wrap" },
    cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 2 },
    day: { flex: 1, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    dayText: { fontSize: 16, color: Palette.ink },
    legend: { flexDirection: "row", flexWrap: "wrap", gap: 14, paddingTop: 6, paddingHorizontal: 4 },
    legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
    swatch: { width: 14, height: 14, borderRadius: 5, borderWidth: 1 },
    legendText: { fontSize: 12, color: Palette.secondary },
});
