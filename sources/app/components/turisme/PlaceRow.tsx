import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { Palette } from "@/constants/theme";
import { Tappable } from "@/components/ui/kit";
import Glyph from "@/components/ui/Glyph";
import type { PlaceCardData } from "@/lib/queries/lokasjoner";

export const openPlace = (p: Pick<PlaceCardData, "slug">) => router.push({ pathname: "/lokalinfo/sted/[slug]", params: { slug: p.slug } });

export default function PlaceRow({ item, last }: { item: PlaceCardData; last?: boolean }) {
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={item.title} onPress={() => openPlace(item)}>
            <View style={styles.row}>
                {item.imageUrl ? <Image source={{ uri: `${item.imageUrl}?w=240&h=240&fit=crop&auto=format` }} style={styles.thumb} contentFit="cover" transition={150} /> : <View style={[styles.thumb, { backgroundColor: Palette.accentSoft }]} />}
                <View style={styles.text}>
                    <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                    {item.description ? <Text style={styles.desc} numberOfLines={2}>{item.description}</Text> : item.kategori ? <Text style={styles.desc} numberOfLines={1}>{item.kategori}</Text> : null}
                </View>
                <Glyph sf="chevron.right" material="chevron-right" size={14} weight="semibold" color={Palette.secondary} />
            </View>
            {last ? null : <View style={styles.separator} />}
        </Tappable>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12, paddingHorizontal: 14 },
    thumb: { width: 56, height: 56, borderRadius: 14, borderCurve: "continuous" },
    text: { flex: 1, gap: 3 },
    title: { fontSize: 17, lineHeight: 22, fontWeight: "600", color: Palette.ink },
    desc: { fontSize: 14, lineHeight: 19, color: Palette.secondary },
    separator: { height: StyleSheet.hairlineWidth, backgroundColor: Palette.border, marginLeft: 84 },
});
