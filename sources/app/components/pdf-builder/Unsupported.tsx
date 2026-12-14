import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Palette } from "@/constants/theme";

export default function Unsupported() {
    return (
        <View style={styles.center}>
            <Text style={styles.title}>Oppdater appen</Text>
            <Text style={styles.text}>Plakatbyggeren krever en nyere versjon av Meløya-appen.</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6, padding: 32, backgroundColor: Palette.background },
    title: { fontSize: 20, fontWeight: "700", color: Palette.ink },
    text: { fontSize: 15, color: Palette.secondary, textAlign: "center" },
});
