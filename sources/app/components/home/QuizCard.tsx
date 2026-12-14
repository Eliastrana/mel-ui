import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import dayjs from "@/utils/dayjsConfig";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { Tappable } from "@/components/ui/kit";
import { QUIZ_END, QUIZ_START } from "@/lib/quiz";

/** The advent quiz on the front page; it leaves again a week after the last day. */
export default function QuizCard() {
    if (dayjs().isAfter(dayjs(QUIZ_END).add(7, "day"))) return null;
    const range = `Fra ${dayjs(QUIZ_START).format("D.")} til ${dayjs(QUIZ_END).format("D. MMM").replace(/\.$/, "").toLowerCase()}`;
    return (
        <View style={{ gap: 10 }}>
            <Text style={styles.title} accessibilityRole="header">Julequiz</Text>
            <Tappable accessibilityRole="button" accessibilityLabel={`10 dager med quiz, ${range}`} onPress={() => router.push("/julequiz")} style={styles.card}>
                <LinearGradient colors={["#7E1F27", "#B3383A", "#D9694C"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                <View style={styles.icon}>
                    <Glyph sf="gift.fill" material="redeem" size={32} color="#B3383A" weight="semibold" />
                </View>
                <View style={styles.bottom}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.label}>10 dager med quiz!</Text>
                        <Text style={styles.hint}>{range}</Text>
                    </View>
                    <View style={styles.go}><Glyph sf="chevron.right" material="chevron-right" size={20} color={Palette.deep} weight="bold" /></View>
                </View>
            </Tappable>
        </View>
    );
}

const styles = StyleSheet.create({
    title: { fontSize: 18, fontWeight: "700", color: Palette.ink },
    card: { width: "100%", aspectRatio: 1.5, padding: 20, borderRadius: 24, borderCurve: "continuous", overflow: "hidden", justifyContent: "space-between", backgroundColor: "#B3383A" },
    icon: { width: 68, height: 68, borderRadius: 34, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
    bottom: { flexDirection: "row", alignItems: "flex-end", gap: 14 },
    go: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
    label: { fontFamily: "Redaction-Bold", fontSize: 42, lineHeight: 44, letterSpacing: -0.8, color: "#fff" },
    hint: { fontSize: 18, fontWeight: "700", color: "rgba(255,255,255,0.9)", marginTop: 6 },
});
