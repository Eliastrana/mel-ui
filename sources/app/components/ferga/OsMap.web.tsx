import { Palette } from "@/constants/theme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

type OsMapProps = {
    variant?: "page" | "card";
};

export default function OsMap({ variant = "page" }: OsMapProps) {
    const heightStyle = variant === "page" ? styles.pageHeight : styles.cardHeight;

    return (
        <View style={[styles.box, heightStyle]}>
            <Text style={styles.title}>Kart er ikke tilgjengelig på web</Text>
            <Text style={styles.sub}>
                Åpne appen på iPhone/Android for å se ferja live.
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    pageHeight: { height: 520 },
    cardHeight: { height: 220 },
    box: {
        width: "100%",
        borderRadius: 16,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: Palette.ink,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0b1220",
        padding: 16,
        gap: 8,
    },
    title: { color: "#cbd5e1", fontWeight: "700" },
    sub: { color: "#cbd5e1", opacity: 0.75, textAlign: "center" },
});
