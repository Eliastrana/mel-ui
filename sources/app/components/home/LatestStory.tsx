import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Reveal from "@/components/ui/Reveal";
import { router } from "expo-router";
import { fetchNewsLatest } from "@/lib/queries/news";
import NewsCard, { type NewsCardData } from "@/components/news/NewsCard";
import { Tappable } from "@/components/ui/kit";
import { Palette } from "@/constants/theme";

/** The newest news story as a full news card. Renders nothing until it has loaded, or if there is none. */
export default function LatestStory() {
    const [item, setItem] = useState<NewsCardData | null>(null);

    useEffect(() => {
        let live = true;
        fetchNewsLatest(1).then((d) => live && setItem(d?.[0] ?? null)).catch(() => {});
        return () => { live = false; };
    }, []);

    if (!item) return null;
    return (
        <Reveal delay={200} style={{ gap: 10 }}>
            {/* The heading is set like "Du er påmeldt" and "I dag", so the sections read alike. */}
            <View style={styles.header}>
                <Text style={styles.title} accessibilityRole="header">Siste nytt</Text>
                <Tappable accessibilityRole="button" hitSlop={10} onPress={() => router.push("/news")}>
                    <Text style={styles.action}>Se alle</Text>
                </Tappable>
            </View>
            <NewsCard nyhet={item} />
        </Reveal>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
    title: { fontSize: 18, fontWeight: "700", color: Palette.ink },
    action: { fontSize: 15, fontWeight: "600", color: Palette.accent },
});
