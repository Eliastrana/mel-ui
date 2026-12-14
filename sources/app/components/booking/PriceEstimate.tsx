import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Palette } from "@/constants/theme";
import { useMuilMember } from "@/lib/member";
import { estimatePrice, type HytteId } from "@/lib/booking";

/** The estimated price for the chosen days, shown before the request is sent. */
export default function PriceEstimate({ hytte, prices, start, end }: { hytte: HytteId; prices: { label: string; value: string }[]; start: string; end: string }) {
    const [member] = useMuilMember();
    const e = estimatePrice(hytte, prices, start, end, member);
    if (!e) return null;
    return (
        <View style={styles.box}>
            <View style={styles.row}>
                <Text style={styles.label}>Omtrentlig pris</Text>
                <Text style={styles.total}>{e.total}</Text>
            </View>
            <Text style={styles.detail}>{e.detail}</Text>
            {e.other ? <Text style={styles.other}>{e.other}</Text> : null}
            <Text style={styles.note}>Prisen er et anslag. Endelig pris bekreftes når forespørselen godkjennes.</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    box: { backgroundColor: Palette.accentSoft, borderRadius: 20, borderCurve: "continuous", padding: 16, gap: 4 },
    row: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
    label: { fontSize: 16, fontWeight: "600", color: Palette.ink },
    total: { fontSize: 24, fontWeight: "800", color: Palette.accent },
    detail: { fontSize: 14, color: Palette.ink },
    other: { fontSize: 13, color: Palette.secondary },
    note: { fontSize: 12, color: Palette.secondary, marginTop: 4 },
});
