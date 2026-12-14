import { selectionFeedback } from "@/lib/feedback";
import { Palette } from "@/constants/theme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Tappable } from "@/components/ui/kit";

type ViewMode = "trips" | "needs";

/** iOS-style segmented control. */
export default function CarpoolToggle({ viewMode, setViewMode, tripsCount, needsCount }: {
    viewMode: ViewMode;
    setViewMode: (v: ViewMode) => void;
    tripsCount: number;
    needsCount: number;
}) {
    const items: { mode: ViewMode; label: string; count: number }[] = [
        { mode: "trips", label: "Turer", count: tripsCount },
        { mode: "needs", label: "Ønsker skyss", count: needsCount },
    ];
    return (
        <View style={styles.wrap} accessibilityRole="tablist">
            {items.map((i) => {
                const active = viewMode === i.mode;
                return (
                    <Tappable key={i.mode} haptic={false} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => { selectionFeedback(); setViewMode(i.mode); }} style={[styles.btn, active && styles.btnActive]}>
                        <Text style={[styles.text, active && styles.textActive]}>{i.label}{i.count ? <Text style={styles.count}>  {i.count}</Text> : null}</Text>
                    </Tappable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { flexDirection: "row", padding: 3, borderRadius: 999, backgroundColor: Palette.inset },
    btn: { flex: 1, height: 36, borderRadius: 999, alignItems: "center", justifyContent: "center" },
    btnActive: { backgroundColor: Palette.surface, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
    text: { fontSize: 14, fontWeight: "600", color: Palette.secondary },
    textActive: { color: Palette.ink },
    count: { color: Palette.accent, fontWeight: "700" },
});
