import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Palette } from "@/constants/theme";
import { Chip, Tappable } from "@/components/ui/kit";
import Glyph from "@/components/ui/Glyph";
import DateTimeField from "@/components/ui/DateTimeField";
import { FREQUENCIES, WEEKDAYS, weekdayOf, type Frequency, type Recurrence } from "@/lib/recurrence";

type End = "never" | "count" | "until";

/** The controls for a repeat rule: how often, which weekdays, and when it stops. Mirrors the `recurrence` fields in Sanity. */
export default function RecurrenceFields({ value, onChange, start }: { value: Recurrence; onChange: (r: Recurrence) => void; start: Date }) {
    const end: End = value.count ? "count" : value.until ? "until" : "never";
    const set = (patch: Partial<Recurrence>) => onChange({ ...value, ...patch });
    const setFrequency = (frequency: Frequency) =>
        onChange({ ...value, frequency, byWeekDay: frequency === "WEEKLY" ? (value.byWeekDay?.length ? value.byWeekDay : [weekdayOf(start)]) : undefined });
    const setEnd = (e: End) => {
        if (e === "never") onChange({ ...value, count: undefined, until: undefined });
        else if (e === "count") onChange({ ...value, count: value.count ?? 10, until: undefined });
        else onChange({ ...value, count: undefined, until: value.until ?? new Date(start.getTime() + 30 * 86400_000).toISOString() });
    };
    const toggleDay = (id: string) => {
        const cur = value.byWeekDay ?? [];
        const next = cur.includes(id) ? cur.filter((d) => d !== id) : [...cur, id];
        if (next.length) set({ byWeekDay: next });
    };
    const unit = FREQUENCIES.find((f) => f.id === value.frequency)!.unit;

    return (
        <View style={{ gap: 12, paddingVertical: 8 }}>
            <View style={styles.chips}>
                {FREQUENCIES.map((f) => <Chip key={f.id} label={f.label} selected={value.frequency === f.id} onPress={() => setFrequency(f.id)} />)}
            </View>

            <Stepper label={`Hver ${value.interval > 1 ? `${value.interval}. ${unit[0]}` : unit[0]}`} value={value.interval} min={1} max={99} onChange={(n) => set({ interval: n })} />

            {value.frequency === "WEEKLY" ? (
                <View style={styles.chips}>
                    {WEEKDAYS.map((d) => <Chip key={d.id} label={d.label} selected={!!value.byWeekDay?.includes(d.id)} onPress={() => toggleDay(d.id)} />)}
                </View>
            ) : null}

            <Text style={styles.label}>Slutter</Text>
            <View style={styles.chips}>
                <Chip label="Aldri" selected={end === "never"} onPress={() => setEnd("never")} />
                <Chip label="Etter antall" selected={end === "count"} onPress={() => setEnd("count")} />
                <Chip label="På dato" selected={end === "until"} onPress={() => setEnd("until")} />
            </View>
            {end === "count" ? <Stepper label={`${value.count} ${value.count === 1 ? "gang" : "ganger"}`} value={value.count ?? 1} min={1} max={999} onChange={(n) => set({ count: n })} /> : null}
            {end === "until" ? <DateTimeField label="Siste dag" value={new Date(value.until ?? start)} minimumDate={start} onChange={(d) => set({ until: d.toISOString() })} /> : null}
        </View>
    );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
    return (
        <View style={styles.stepper}>
            <Text style={styles.stepLabel}>{label}</Text>
            <View style={styles.stepButtons}>
                <Tappable accessibilityRole="button" accessibilityLabel="Mindre" disabled={value <= min} onPress={() => onChange(Math.max(min, value - 1))} style={[styles.stepBtn, value <= min && { opacity: 0.35 }]}>
                    <Glyph sf="minus" material="remove" size={16} color={Palette.accent} weight="bold" />
                </Tappable>
                <Tappable accessibilityRole="button" accessibilityLabel="Mer" disabled={value >= max} onPress={() => onChange(Math.min(max, value + 1))} style={[styles.stepBtn, value >= max && { opacity: 0.35 }]}>
                    <Glyph sf="plus" material="add" size={16} color={Palette.accent} weight="bold" />
                </Tappable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    label: { fontSize: 14, fontWeight: "600", color: Palette.secondary },
    stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 40 },
    stepLabel: { fontSize: 16, color: Palette.ink },
    stepButtons: { flexDirection: "row", gap: 8 },
    stepBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: Palette.accentSoft, alignItems: "center", justifyContent: "center" },
});
