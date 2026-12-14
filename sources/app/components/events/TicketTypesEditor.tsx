import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Palette } from "@/constants/theme";
import { Tappable } from "@/components/ui/kit";
import Glyph from "@/components/ui/Glyph";

export type TicketTypeRow = { id: string; name: string; price: string };
export const ticketRow = (name = "", price = ""): TicketTypeRow => ({ id: Math.random().toString(36).slice(2, 9), name, price });

/** Suggested names for new types, in order; they can be edited. */
const DEFAULT_NAMES = ["Voksen", "Barn", "Honnør"];
const nextName = (rows: TicketTypeRow[]) => DEFAULT_NAMES.find((n) => !rows.some((r) => r.name.trim().toLowerCase() === n.toLowerCase())) ?? "";

const ROW = 58;
const STEP = ROW + 8;
const MAX = 8;

const slotsOf = (rows: TicketTypeRow[]) => Object.fromEntries(rows.map((r, i) => [r.id, i])) as Record<string, number>;
const tick = () => void Haptics.selectionAsync().catch(() => {});
const lift = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

/** The ticket types of an event: name and price per type, dragged by the handle into the order buyers see them. */
export default function TicketTypesEditor({ rows, onChange, onDragging }: { rows: TicketTypeRow[]; onChange: (rows: TicketTypeRow[]) => void; onDragging: (dragging: boolean) => void }) {
    // Where each row sits, shared with the UI thread so the others can make room while one is dragged.
    const slots = useSharedValue<Record<string, number>>(slotsOf(rows));
    const order = rows.map((r) => r.id).join();
    useEffect(() => { slots.value = slotsOf(rows); }, [order]);

    const commit = (next: Record<string, number>) => {
        onDragging(false);
        onChange([...rows].sort((a, b) => next[a.id] - next[b.id]));
    };
    const move = (index: number, by: number) => {
        const to = index + by;
        if (to < 0 || to >= rows.length) return;
        const next = [...rows];
        [next[index], next[to]] = [next[to], next[index]];
        onChange(next);
    };
    const patch = (id: string, v: Partial<TicketTypeRow>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...v } : r)));

    return (
        <View style={{ gap: 10, paddingVertical: 10 }}>
            {rows.length > 1 ? <Text style={styles.hint}>Dra i håndtaket for å endre rekkefølgen kjøperne ser.</Text> : null}
            <View style={{ height: rows.length * STEP - 8 }}>
                {rows.map((r, i) => (
                    <Row key={r.id} row={r} index={i} count={rows.length} slots={slots}
                        onChange={(v) => patch(r.id, v)}
                        onRemove={() => onChange(rows.filter((x) => x.id !== r.id))}
                        onMove={(by) => move(i, by)}
                        onStart={() => { onDragging(true); lift(); }}
                        onDrop={commit} />
                ))}
            </View>
            {rows.length < MAX ? (
                <Tappable accessibilityRole="button" onPress={() => onChange([...rows, ticketRow(nextName(rows))])} style={styles.add}>
                    <Glyph sf="plus" material="add" size={15} color={Palette.accent} weight="bold" />
                    <Text style={styles.addText}>Legg til billettype</Text>
                </Tappable>
            ) : null}
        </View>
    );
}

function Row({ row, index, count, slots, onChange, onRemove, onMove, onStart, onDrop }: {
    row: TicketTypeRow; index: number; count: number; slots: SharedValue<Record<string, number>>;
    onChange: (v: Partial<TicketTypeRow>) => void; onRemove: () => void; onMove: (by: number) => void;
    onStart: () => void; onDrop: (slots: Record<string, number>) => void;
}) {
    const dragging = useSharedValue(false);
    const y = useSharedValue(index * STEP);
    const from = useSharedValue(0);
    const id = row.id;

    const pan = Gesture.Pan()
        .enabled(count > 1)
        .activateAfterLongPress(120)
        .onStart(() => {
            dragging.value = true;
            from.value = (slots.value[id] ?? index) * STEP;
            y.value = from.value;
            runOnJS(onStart)();
        })
        .onUpdate((e) => {
            y.value = Math.max(0, Math.min((count - 1) * STEP, from.value + e.translationY));
            const target = Math.round(y.value / STEP);
            const current = slots.value[id];
            if (target === current) return;
            const next = { ...slots.value };
            for (const key in next) if (next[key] === target) next[key] = current;
            next[id] = target;
            slots.value = next;
            runOnJS(tick)();
        })
        .onFinalize(() => {
            if (!dragging.value) return;
            dragging.value = false;
            runOnJS(onDrop)(slots.value);
        });

    const style = useAnimatedStyle(() => ({
        transform: [
            { translateY: dragging.value ? y.value : withSpring((slots.value[id] ?? index) * STEP, { damping: 22, stiffness: 260 }) },
            { scale: withTiming(dragging.value ? 1.03 : 1, { duration: 120 }) },
        ],
        zIndex: dragging.value ? 10 : 1,
        shadowOpacity: withTiming(dragging.value ? 0.18 : 0, { duration: 120 }),
    }));

    return (
        <Animated.View style={[styles.row, style]}>
            {count > 1 ? (
                <GestureDetector gesture={pan}>
                    <View style={styles.handle} accessible accessibilityRole="adjustable" accessibilityLabel={`Flytt ${row.name || "billettype"}`}
                        accessibilityActions={[{ name: "increment", label: "Flytt ned" }, { name: "decrement", label: "Flytt opp" }]}
                        onAccessibilityAction={(e) => onMove(e.nativeEvent.actionName === "increment" ? 1 : -1)}>
                        <Glyph sf="line.3.horizontal" material="drag-handle" size={18} color={Palette.secondary} />
                    </View>
                </GestureDetector>
            ) : <View style={{ width: 14 }} />}
            <TextInput style={styles.name} placeholder="Billettype, f.eks. Voksen" placeholderTextColor={Palette.secondary} value={row.name} onChangeText={(name) => onChange({ name })} maxLength={40} />
            <View style={styles.price}>
                <TextInput style={styles.priceInput} placeholder="0" placeholderTextColor={Palette.secondary} value={row.price} onChangeText={(v) => onChange({ price: v.replace(/\D/g, "") })} keyboardType="number-pad" maxLength={6} accessibilityLabel="Pris i kroner" />
                <Text style={styles.kr}>kr</Text>
            </View>
            {count > 1 ? (
                <Tappable accessibilityRole="button" accessibilityLabel="Fjern billettype" onPress={onRemove} hitSlop={8} style={styles.remove}>
                    <Glyph sf="xmark" material="close" size={12} color={Palette.secondary} weight="bold" />
                </Tappable>
            ) : null}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    hint: { fontSize: 13, color: Palette.secondary },
    row: { position: "absolute", left: 0, right: 0, top: 0, height: ROW, flexDirection: "row", alignItems: "center", gap: 6, paddingRight: 10, borderRadius: 18, borderCurve: "continuous", backgroundColor: Palette.background, shadowColor: "#000", shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
    handle: { width: 42, height: ROW, alignItems: "center", justifyContent: "center" },
    name: { flex: 1, fontSize: 16, fontWeight: "600", color: Palette.ink, height: ROW },
    price: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: Palette.surface, borderRadius: 12, paddingHorizontal: 10, height: 40 },
    priceInput: { minWidth: 40, textAlign: "right", fontSize: 17, fontWeight: "700", color: Palette.ink, fontVariant: ["tabular-nums"], height: 40 },
    kr: { fontSize: 14, color: Palette.secondary },
    remove: { width: 28, height: 28, borderRadius: 14, backgroundColor: Palette.surface, alignItems: "center", justifyContent: "center" },
    add: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 46, borderRadius: 999, backgroundColor: Palette.accentSoft },
    addText: { fontSize: 15, fontWeight: "700", color: Palette.accent },
});
