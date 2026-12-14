import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { Palette } from "@/constants/theme";
import { Tappable, cardShadow } from "@/components/ui/kit";
import Glyph from "@/components/ui/Glyph";
import type { LokalinfoCardData } from "@/lib/queries/lokalinfo";

const open = (item: LokalinfoCardData) => item.slug && router.push({ pathname: "/lokalinfo/[slug]", params: { slug: item.slug } });

/** A row in a category group: small photo, title and the first lines of the ingress. */
export function LokalinfoRow({ item, last }: { item: LokalinfoCardData; last?: boolean }) {
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={item.title} onPress={() => open(item)}>
            <View style={styles.row}>
                {item.imageUrl ? <Image source={{ uri: `${item.imageUrl}?w=240&h=240&fit=crop&auto=format` }} style={styles.thumb} contentFit="cover" transition={150} /> : <View style={[styles.thumb, { backgroundColor: Palette.accentSoft }]} />}
                <View style={styles.rowText}>
                    <Text style={styles.rowTitle} numberOfLines={2}>{item.title}</Text>
                    {item.ingress ? <Text style={styles.rowIngress} numberOfLines={2}>{item.ingress}</Text> : null}
                </View>
                <Glyph sf="chevron.right" material="chevron-right" size={14} weight="semibold" color={Palette.secondary} />
            </View>
            {last ? null : <View style={styles.separator} />}
        </Tappable>
    );
}

/** A larger card for the featured row, like the site's front-page section. */
export function LokalinfoFeatured({ item }: { item: LokalinfoCardData }) {
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={item.title} onPress={() => open(item)} style={[styles.featured, cardShadow]}>
            {item.imageUrl ? <Image source={{ uri: `${item.imageUrl}?w=640&h=400&fit=crop&auto=format` }} style={styles.featuredImage} contentFit="cover" transition={200} /> : <View style={[styles.featuredImage, { backgroundColor: Palette.accentSoft }]} />}
            <View style={styles.featuredBody}>
                {item.kategori ? <Text style={styles.featuredKategori} numberOfLines={1}>{item.kategori}</Text> : null}
                <Text style={styles.featuredTitle} numberOfLines={2}>{item.title}</Text>
            </View>
        </Tappable>
    );
}

/** The same card as the featured row, for a cabin you can book. */
export function BookingCard({ title, imageUrl, onPress, label = "Booking" }: { title: string; imageUrl?: string | number; onPress: () => void; /** The small line above the title. */ label?: string }) {
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={label === "Booking" ? `Book ${title}` : title} onPress={onPress} style={[styles.featured, cardShadow]}>
            {imageUrl ? <Image source={typeof imageUrl === "number" ? imageUrl : { uri: `${imageUrl}?w=640&h=400&fit=crop&auto=format` }} style={styles.featuredImage} contentFit="cover" transition={200} /> : <View style={[styles.featuredImage, { backgroundColor: Palette.accentSoft, alignItems: "center", justifyContent: "center" }]}><Glyph sf="building.2.fill" material="apartment" size={40} color={Palette.accent} /></View>}
            <View style={styles.featuredBody}>
                <Text style={styles.featuredKategori} numberOfLines={1}>{label}</Text>
                <Text style={styles.featuredTitle} numberOfLines={2}>{title}</Text>
            </View>
        </Tappable>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12, paddingHorizontal: 14 },
    thumb: { width: 56, height: 56, borderRadius: 14, borderCurve: "continuous" },
    rowText: { flex: 1, gap: 3 },
    rowTitle: { fontSize: 17, lineHeight: 22, fontWeight: "600", color: Palette.ink },
    rowIngress: { fontSize: 14, lineHeight: 19, color: Palette.secondary },
    separator: { height: StyleSheet.hairlineWidth, backgroundColor: Palette.border, marginLeft: 84 },
    featured: { width: 240, borderRadius: 22, borderCurve: "continuous", backgroundColor: Palette.surface, overflow: "hidden" },
    featuredImage: { width: "100%", height: 140 },
    featuredBody: { padding: 14, gap: 4, minHeight: 84 },
    featuredKategori: { fontSize: 12, fontWeight: "700", color: Palette.accent },
    featuredTitle: { fontSize: 17, lineHeight: 22, fontWeight: "700", letterSpacing: -0.2, color: Palette.ink },
});
