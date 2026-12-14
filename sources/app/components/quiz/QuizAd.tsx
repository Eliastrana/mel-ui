import ForwardArrow from "@/components/ui/ForwardArrow";
import { Palette } from "@/constants/theme";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { fetchQuizForDate } from "@/lib/queries/quizSanity";

function getOsloParts(d: Date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Oslo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(d);

    const get = (type: string) => parts.find((p) => p.type === type)?.value;
    return {
        year: Number(get("year")),
        month: Number(get("month")),
        day: Number(get("day")),
    };
}

function osloDateString(d: Date = new Date()) {
    const { year, month, day } = getOsloParts(d);
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export default function QuizAd() {
    const todayStr = useMemo(() => osloDateString(new Date()), []);


    const [loading, setLoading] = useState(true);
    const [quizTitle, setQuizTitle] = useState<string | null>(null);
    const [firstQuestion, setFirstQuestion] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                setLoading(true);

                const quiz = await fetchQuizForDate(todayStr);
                const title = quiz?.title ?? "Dagens quiz";
                const q1 = quiz?.questions?.[0]?.question ?? null;

                if (!cancelled) {
                    setQuizTitle(title);
                    setFirstQuestion(q1);
                }
            } catch {
                if (!cancelled) {
                    setQuizTitle("Dagens quiz");
                    setFirstQuestion(null);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        load();
        return () => {
            cancelled = true;
        };
    }, [todayStr]);

    return (
            <Pressable onPress={() => router.push("/quiz")} accessibilityRole="button" style={({ pressed }) => [styles.card, { opacity: pressed ? 0.85 : 1 }]}>
                <View style={{ flex: 1, gap: 7 }}>
                    <Text style={styles.label}>En liten hjernetrim</Text>
                    <Text style={styles.title}>{loading ? 'Dagens quiz' : quizTitle ?? 'Dagens quiz'}</Text>
                    <Text style={styles.subtitle}>{firstQuestion ?? 'Ta en pause med dagens spørsmål og ukens toppliste.'}</Text>
                    <Text style={styles.cta}>Åpne dagens quiz  <ForwardArrow size={14} color={Palette.sand} /></Text>
                </View>
                <Text style={styles.mark} accessibilityElementsHidden>?</Text>
            </Pressable>

    );
}
const styles = StyleSheet.create({
    card: { backgroundColor: Palette.ink, borderRadius: 26, borderCurve: 'continuous', padding: 24, flexDirection: 'row', alignItems: 'center', gap: 16 },
    label: { color: '#B6D5C9', fontSize: 14, fontWeight: '600' },
    title: { color: 'white', fontSize: 23, fontWeight: '600', letterSpacing: -0.6 },
    subtitle: { color: '#D0E0D8', fontSize: 14, lineHeight: 21 },
    cta: { color: Palette.sand, fontSize: 14, fontWeight: '600', marginTop: 9 },
    mark: { color: Palette.sand, fontSize: 74, fontWeight: '300' },
});
