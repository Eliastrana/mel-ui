import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Reveal from "@/components/ui/Reveal";
import { router } from "expo-router";
import { fetchNewsLatest } from "@/lib/queries/news";
import NewsCard, { type NewsCardData } from "@/components/news/NewsCard";
import { SectionHeader } from "@/components/ui/kit";
import { Palette } from "@/constants/theme";

/** One lead story plus two compact rows. */
export default function LatestNews() {
    const [items, setItems] = useState<NewsCardData[] | null>(null);

    useEffect(() => {
        let live = true;
        fetchNewsLatest(3).then((d) => live && setItems(d ?? [])).catch(() => live && setItems([]));
        return () => { live = false; };
    }, []);

    return (
        <Reveal delay={440} style={{ gap: 14 }}>
            <SectionHeader title="Nyheter" action="Se alle" onAction={() => router.push("/news")} />
            {items === null ? (
                <ActivityIndicator color={Palette.accent} style={{ paddingVertical: 24 }} />
            ) : items.length === 0 ? (
                <Text style={styles.muted}>Ingen nyheter akkurat nå.</Text>
            ) : (
                <View style={{ gap: 16 }}>
                    {items.map((n) => <NewsCard key={n._id} nyhet={n} />)}
                </View>
            )}
        </Reveal>
    );
}

const styles = StyleSheet.create({ muted: { color: Palette.secondary, fontSize: 15 } });
