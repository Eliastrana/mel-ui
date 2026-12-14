import React, { useMemo } from "react";
import { View } from "react-native";
// The pure-JS core of `qrcode` (no Node APIs), so it runs in React Native.
// @ts-ignore
import QR from "qrcode/lib/core/qrcode";

/** A QR code drawn with plain views, one view per run of dark cells. */
export default function QrCode({ value, size, color = "#0f2f2d" }: { value: string; size: number; color?: string }) {
    const { n, runs } = useMemo(() => {
        const m = QR.create(value, { errorCorrectionLevel: "M" }).modules as { size: number; data: Uint8Array };
        const rows: { x: number; w: number }[][] = [];
        for (let y = 0; y < m.size; y++) {
            const r: { x: number; w: number }[] = [];
            for (let x = 0; x < m.size; x++) {
                if (!m.data[y * m.size + x]) continue;
                const last = r[r.length - 1];
                if (last && last.x + last.w === x) last.w++; else r.push({ x, w: 1 });
            }
            rows.push(r);
        }
        return { n: m.size, runs: rows };
    }, [value]);
    const cell = size / n;
    return (
        <View accessible accessibilityRole="image" accessibilityLabel="QR-kode for billetten" style={{ width: size, height: size }}>
            {runs.map((r, y) => r.map((s, i) => <View key={`${y}-${i}`} style={{ position: "absolute", left: s.x * cell, top: y * cell, width: s.w * cell + 0.5, height: cell + 0.5, backgroundColor: color }} />))}
        </View>
    );
}
