import React, { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Switch, Text, View } from "react-native";
import { Palette } from "@/constants/theme";
import { selectionFeedback } from "@/lib/feedback";

/** Settings-style row with a native switch; shows a spinner while the change is saved. */
export default function AlertRow({ title, detail, value, onChange, icon }: {
    title: string;
    detail?: string;
    value: boolean;
    onChange: (next: boolean) => Promise<unknown>;
    icon?: React.ReactNode;
}) {
    const [busy, setBusy] = useState(false);
    return (
        <View style={styles.row}>
            {icon ? <View style={styles.icon}>{icon}</View> : null}
            <View style={{ flex: 1 }}>
                <Text style={styles.title}>{title}</Text>
                {detail ? <Text style={styles.detail}>{detail}</Text> : null}
            </View>
            {busy ? <ActivityIndicator /> : (
                <Switch
                    accessibilityLabel={title}
                    value={value}
                    trackColor={{ true: Palette.accent }}
                    onValueChange={async (next) => {
                        selectionFeedback();
                        setBusy(true);
                        try { await onChange(next); } catch { Alert.alert("Kunne ikke endre varselet", "Sjekk nettforbindelsen og prøv igjen."); } finally { setBusy(false); }
                    }}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
    icon: { width: 30, height: 30, borderRadius: 9, backgroundColor: Palette.accentSoft, alignItems: "center", justifyContent: "center" },
    title: { fontSize: 17, color: Palette.ink },
    detail: { fontSize: 13, color: Palette.secondary, marginTop: 1 },
});
