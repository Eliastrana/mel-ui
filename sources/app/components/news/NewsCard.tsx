import React from "react";
import { ActionSheetIOS, Platform, Share, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { Palette } from "@/constants/theme";
import { Avatar } from "@/components/carpool/carpoolShared";
import { Tappable, cardShadow } from "@/components/ui/kit";
import { dateLocale } from "@/lib/i18n";

export type NewsCardData = {
    _id: string;
    title: string;
    slug: string;
    publishedAt: string;
    excerpt?: string;
    kategori?: string;
    mainImageUrl?: string;
    journalist?: { name?: string; imageUrl?: string };
};

export type NewsCardVariant = "default" | "compact";

export function formatNewsDate(iso?: string, long = false) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(dateLocale(), long ? { day: "numeric", month: "long", year: "numeric" } : { day: "numeric", month: "short" });
}

export const newsShareUrl = (slug: string) => `https://www.meloya.no/nyhet/${slug}`;

export function shareNews(n: Pick<NewsCardData, "title" | "slug">) {
    const url = newsShareUrl(n.slug);
    // iOS uses the `url` field for rich link previews; Android only reads `message`.
    return Share.share(Platform.OS === "ios" ? { title: n.title, url } : { title: n.title, message: `${n.title}\n${url}` }).catch(() => {});
}

/** Long-press: native action sheet on iOS, straight to the share sheet elsewhere. */
function longPressMenu(n: NewsCardData) {
    if (Platform.OS !== "ios") return void shareNews(n);
    ActionSheetIOS.showActionSheetWithOptions({ title: n.title, options: ["Del", "Avbryt"], cancelButtonIndex: 1 }, (i) => { if (i === 0) void shareNews(n); });
}

export default function NewsCard({ nyhet, variant = "default" }: { nyhet: NewsCardData; variant?: NewsCardVariant }) {
    const href = { pathname: "/news/[slug]", params: { slug: nyhet.slug } } as const;
    const date = formatNewsDate(nyhet.publishedAt);

    return (
        <Tappable accessibilityRole="button" accessibilityLabel={nyhet.title} onPress={() => router.push(href)} onLongPress={() => longPressMenu(nyhet)} delayLongPress={350}>
                {variant === "compact" ? (
                    <View style={styles.compact}>
                        {nyhet.mainImageUrl ? <Image source={{ uri: nyhet.mainImageUrl }} style={styles.thumb} contentFit="cover" transition={150} /> : <View style={[styles.thumb, { backgroundColor: Palette.accentSoft }]} />}
                        <View style={{ flex: 1, gap: 4 }}>
                            <View style={styles.metaRow}>
                                {nyhet.kategori ? <View style={styles.pill}><Text style={styles.pillText} numberOfLines={1}>{nyhet.kategori}</Text></View> : null}
                                <Text style={styles.date}>{date}</Text>
                            </View>
                            <Text style={styles.compactTitle} numberOfLines={3}>{nyhet.title}</Text>
                        </View>
                    </View>
                ) : (
                    <View style={[styles.card, cardShadow]}>
                        {nyhet.mainImageUrl ? <Image source={{ uri: nyhet.mainImageUrl }} style={styles.cardImage} contentFit="cover" transition={200} /> : null}
                        <View style={styles.cardBody}>
                            <View style={styles.metaRow}>
                                {nyhet.kategori ? <View style={styles.pill}><Text style={styles.pillText} numberOfLines={1}>{nyhet.kategori}</Text></View> : null}
                                <Text style={styles.date}>{date}</Text>
                            </View>
                            <Text style={styles.cardTitle} numberOfLines={3}>{nyhet.title}</Text>
                            {nyhet.excerpt ? <Text style={styles.excerpt} numberOfLines={2}>{nyhet.excerpt}</Text> : null}
                            {nyhet.journalist?.name ? (
                                <View style={styles.author}>
                                    <Avatar name={nyhet.journalist.name} photo={nyhet.journalist.imageUrl} size={28} />
                                    <Text style={styles.by} numberOfLines={1}>{nyhet.journalist.name}</Text>
                                </View>
                            ) : null}
                        </View>
                    </View>
                )}
        </Tappable>
    );
}

const styles = StyleSheet.create({
    card: { borderRadius: 24, borderCurve: "continuous", overflow: "hidden", backgroundColor: Palette.surface },
    cardImage: { width: "100%", aspectRatio: 16 / 10, backgroundColor: Palette.inset },
    cardBody: { padding: 18, gap: 6 },
    metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    pill: { flexShrink: 1, paddingHorizontal: 11, height: 26, borderRadius: 13, justifyContent: "center", backgroundColor: Palette.accentSoft },
    pillText: { fontSize: 13, fontWeight: "600", color: Palette.accent },
    date: { fontSize: 13, fontWeight: "600", color: Palette.ink },
    cardTitle: { fontSize: 20, lineHeight: 26, fontWeight: "700", letterSpacing: -0.3, color: Palette.ink },
    excerpt: { fontSize: 15, lineHeight: 21, fontWeight: "500", color: Palette.ink },
    author: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
    by: { flex: 1, fontSize: 14, fontWeight: "600", color: Palette.ink },

    // Same look as the event rows on the front page: 20 pt corners, 14 pt padding, a small picture. Those rows are clipped
    // (overflow hidden), which on iOS removes their shadow, so this card has none either.
    compact: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, borderCurve: "continuous", backgroundColor: Palette.surface },
    thumb: { width: 64, height: 64, borderRadius: 12, borderCurve: "continuous", backgroundColor: Palette.inset },
    compactTitle: { fontSize: 17, lineHeight: 22, fontWeight: "600", color: Palette.ink },
});
