import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Palette } from "@/constants/theme";
import { isMemberPrice, useMuilMember } from "@/lib/member";

type Row = { label: string; value: string };

/** Price rows. For a MUIL member the member prices come first and large, the general ones small and muted. */
export default function PriceList({ prices }: { prices: Row[] }) {
    const [member] = useMuilMember();
    const mine = member ? prices.filter((p) => isMemberPrice(p.label)) : [];
    const rest = member && mine.length ? prices.filter((p) => !isMemberPrice(p.label)) : prices;
    return (
        <View>
            {mine.map((p, i) => (
                <View key={`m${p.label}${i}`}>
                    {i > 0 ? <View style={styles.sep} /> : null}
                    <View style={styles.row}>
                        <Text style={[styles.label, styles.labelBig]}>{p.label}</Text>
                        <Text style={styles.valueBig}>{p.value}</Text>
                    </View>
                </View>
            ))}
            {rest.map((p, i) => (
                <View key={`r${p.label}${i}`}>
                    {i > 0 || mine.length ? <View style={styles.sep} /> : null}
                    <View style={[styles.row, mine.length ? styles.rowSmall : null]}>
                        <Text style={[styles.label, mine.length ? styles.labelSmall : null]}>{p.label}</Text>
                        <Text style={mine.length ? styles.valueSmall : styles.value}>{p.value}</Text>
                    </View>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10 },
    rowSmall: { paddingVertical: 6 },
    sep: { height: StyleSheet.hairlineWidth, backgroundColor: Palette.border },
    label: { flex: 1, paddingRight: 10, fontSize: 16, color: Palette.ink },
    labelBig: { fontSize: 18, fontWeight: "600" },
    labelSmall: { fontSize: 13, color: Palette.secondary },
    value: { fontSize: 16, fontWeight: "700", color: Palette.accent },
    valueBig: { fontSize: 20, fontWeight: "800", color: Palette.accent },
    valueSmall: { fontSize: 13, fontWeight: "600", color: Palette.secondary },
});
