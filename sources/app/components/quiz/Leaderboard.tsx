import { Palette } from "@/constants/theme";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";

import { getDailyLeaderboard, getWeeklyLeaderboard, type WeeklyUserScore } from "@/lib/quizResults";
import { subscribePublicUsersProfiles, type PublicUser } from "@/lib/publicUsers";

type Props = {
    weekDates: string[];
    todayStr: string;
};

type Mode = "today" | "week";

export default function Leaderboard({ weekDates, todayStr }: Props) {
    const [mode, setMode] = useState<Mode>("week");
    const [scores, setScores] = useState<WeeklyUserScore[]>([]);
    const [publicUsers, setPublicUsers] = useState<Map<string, PublicUser>>(new Map());
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsub = subscribePublicUsersProfiles(setPublicUsers);
        return () => unsub();
    }, []);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                setLoading(true);
                const data =
                    mode === "today"
                        ? await getDailyLeaderboard(todayStr, 20)
                        : await getWeeklyLeaderboard(weekDates, 20);

                if (!cancelled) setScores(data);
            } catch (e) {
                console.error(e);
                if (!cancelled) setScores([]);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        load();
        return () => {
            cancelled = true;
        };
    }, [mode, todayStr, weekDates]);

    const title = mode === "today" ? "Toppliste – i dag" : "Toppliste – denne uka";

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.h2}>{title}</Text>

                <View style={styles.switchRow}>
                    <Pressable onPress={() => setMode("today")} style={[styles.pill, mode === "today" && styles.pillActive]}>
                        <Text style={[styles.pillText, mode === "today" && styles.pillTextActive]}>I dag</Text>
                    </Pressable>
                    <Pressable onPress={() => setMode("week")} style={[styles.pill, mode === "week" && styles.pillActive]}>
                        <Text style={[styles.pillText, mode === "week" && styles.pillTextActive]}>Denne uka</Text>
                    </Pressable>
                </View>
            </View>

            {loading ? (
                <View style={{ paddingVertical: 12 }}>
                    <ActivityIndicator />
                    <Text style={styles.muted}>Laster topplisten…</Text>
                </View>
            ) : scores.length === 0 ? (
                <Text style={styles.muted}>Ingen resultater ennå.</Text>
            ) : (
                <View style={{ marginTop: 10 }}>
                    {scores.map((score, index) => {
                        const p = publicUsers.get(score.userId);
                        const name = p?.displayName ?? "Ukjent";
                        const photo = p?.photoURL ?? null;

                        const initials = name
                            .split(" ")
                            .filter(Boolean)
                            .map((s) => s[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase();

                        return (
                            <View key={score.userId} style={styles.row}>
                                <Text style={styles.rank}>{index + 1}.</Text>

                                <View style={styles.avatar}>
                                    {photo ? (
                                        <Image source={{ uri: photo }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
                                    ) : (
                                        <View style={styles.initialsWrap}>
                                            <Text style={styles.initials}>{initials}</Text>
                                        </View>
                                    )}
                                </View>

                                <View style={{ flex: 1 }}>
                                    <Text style={styles.name}>{name}</Text>
                                    <Text style={styles.score}>
                                        {score.totalCorrect} / {score.totalQuestions} riktige
                                    </Text>
                                </View>
                            </View>
                        );
                    })}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: { marginTop: 16, borderRadius: 18, padding: 20, backgroundColor: Palette.surface },
    header: { gap: 10 },
    h2: { color: Palette.ink, fontSize: 22, fontWeight: "700" },

    switchRow: { flexDirection: "row", gap: 8 },
    pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: Palette.inset },
    pillActive: { backgroundColor: Palette.accent },
    pillText: { fontSize: 12, fontWeight: "800", opacity: 0.85 },
    pillTextActive: { color: "white", opacity: 1 },

    muted: { marginTop: 8, opacity: 0.75 },

    row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(0,0,0,0.12)" },
    rank: { width: 26, textAlign: "center", opacity: 0.7, fontWeight: "700" },

    avatar: { width: 36, height: 36, borderRadius: 999, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.7)" },
    initialsWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
    initials: { fontWeight: "700", opacity: 0.8 },

    name: { fontWeight: "700" },
    score: { marginTop: 2, fontSize: 12, opacity: 0.75 },
});
