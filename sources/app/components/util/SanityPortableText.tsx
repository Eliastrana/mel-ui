import React from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { PortableText, type PortableTextComponents } from "@portabletext/react-native";
import type { PortableTextBlock } from "@portabletext/types";
import { Palette } from "@/constants/theme";
import { EmbedBlock, GalleryBlock, ImageBlock, VideoBlock, openExternal } from "@/components/news/blocks/media";
import PollBlock from "@/components/news/blocks/PollBlock";
import EventRefBlock from "@/components/news/blocks/EventRefBlock";

type Props = { value: PortableTextBlock[] };

const BULLETS = ["•", "◦", "▪"];

function openLink(href: string) {
    // Links back into meloya.no articles stay inside the app.
    const article = href.match(/^https?:\/\/(?:www\.)?meloya\.no\/nyhet\/([^/?#]+)/i);
    if (article) return router.push({ pathname: "/news/[slug]", params: { slug: article[1] } });
    const info = href.match(/^https?:\/\/(?:www\.)?meloya\.no\/lokalinfo\/([^/?#]+)/i);
    if (info) return router.push({ pathname: "/lokalinfo/[slug]", params: { slug: info[1] } });
    const place = href.match(/^https?:\/\/(?:www\.)?meloya\.no\/lokasjoner\/([^/?#]+)/i);
    if (place) return router.push({ pathname: "/lokalinfo/sted/[slug]", params: { slug: place[1] } });
    if (href.startsWith("/lokasjoner/")) return router.push({ pathname: "/lokalinfo/sted/[slug]", params: { slug: href.split("/")[2] } });
    if (href.startsWith("/lokalinfo/")) return router.push({ pathname: "/lokalinfo/[slug]", params: { slug: href.split("/")[2] } });
    if (href.startsWith("/nyhet/")) return router.push({ pathname: "/news/[slug]", params: { slug: href.split("/")[2] } });
    if (/^(mailto|tel|sms):/i.test(href)) return void Linking.openURL(href).catch(() => {});
    if (/^https?:\/\//i.test(href)) return void openExternal(href);
    return void Linking.openURL(href).catch(() => {});
}

const components: PortableTextComponents = {
    types: {
        image: ({ value }) => <ImageBlock value={value} />,
        video: ({ value }) => <VideoBlock value={value} />,
        iframeEmbed: ({ value }) => <EmbedBlock value={value} />,
        gallery: ({ value }) => <GalleryBlock value={value} />,
        eventRef: ({ value }) => <EventRefBlock value={value} />,
        poll: ({ value }) => (
            <PollBlock
                pollId={`nyhet_poll_${value._key}`}
                question={value.question}
                options={(value.options ?? []).map((o: any) => ({ id: o._key, label: o.label }))}
            />
        ),
        code: ({ value }) => (
            <View style={styles.code}><Text style={styles.codeText} selectable>{value?.code}</Text></View>
        ),
    },

    // Unknown block types are skipped instead of printing a dev warning in the article.
    unknownType: () => null,
    unknownMark: ({ children }) => <>{children}</>,

    marks: {
        strong: ({ children }) => <Text style={styles.strong}>{children}</Text>,
        em: ({ children }) => <Text style={styles.em}>{children}</Text>,
        underline: ({ children }) => <Text style={styles.underline}>{children}</Text>,
        "strike-through": ({ children }) => <Text style={styles.strike}>{children}</Text>,
        code: ({ children }) => <Text style={styles.inlineCode}>{children}</Text>,
        link: ({ children, value }) => {
            const href: string | undefined = value?.href;
            if (!href) return <>{children}</>;
            return <Text style={styles.link} accessibilityRole="link" onPress={() => openLink(href)}>{children}</Text>;
        },
    },

    block: {
        h1: ({ children }) => <Text accessibilityRole="header" style={styles.h1}>{children}</Text>,
        h2: ({ children }) => <Text accessibilityRole="header" style={styles.h2}>{children}</Text>,
        h3: ({ children }) => <Text accessibilityRole="header" style={styles.h3}>{children}</Text>,
        h4: ({ children }) => <Text accessibilityRole="header" style={styles.h4}>{children}</Text>,
        blockquote: ({ children }) => (
            <View style={styles.quote}><Text style={styles.quoteText}>{children}</Text></View>
        ),
        normal: ({ children }) => <Text style={styles.p}>{children}</Text>,
    },

    list: {
        bullet: ({ children }) => <View style={styles.list}>{children}</View>,
        number: ({ children }) => <View style={styles.list}>{children}</View>,
    },

    listItem: {
        bullet: ({ children, value }) => {
            const level = Math.max(0, (value?.level ?? 1) - 1);
            return (
                <View style={[styles.item, { paddingLeft: level * 18 }]}>
                    <Text style={styles.marker}>{BULLETS[level % BULLETS.length]}</Text>
                    <Text style={styles.itemText}>{children}</Text>
                </View>
            );
        },
        number: ({ children, value, index }) => {
            const level = Math.max(0, (value?.level ?? 1) - 1);
            return (
                <View style={[styles.item, { paddingLeft: level * 18 }]}>
                    <Text style={[styles.marker, styles.numMarker]}>{index + 1}.</Text>
                    <Text style={styles.itemText}>{children}</Text>
                </View>
            );
        },
    },
};

export default function SanityPortableTextRN({ value }: Props) {
    return (
        <View style={styles.root}>
            <PortableText value={value} components={components} />
        </View>
    );
}

const body = { fontSize: 17, lineHeight: 28, color: Palette.ink } as const;

const styles = StyleSheet.create({
    root: { width: "100%" },
    h1: { fontSize: 32, lineHeight: 38, fontWeight: "800", letterSpacing: -0.8, color: Palette.ink, marginTop: 28, marginBottom: 10 },
    h2: { fontSize: 26, lineHeight: 32, fontWeight: "800", letterSpacing: -0.6, color: Palette.ink, marginTop: 26, marginBottom: 8 },
    h3: { fontSize: 21, lineHeight: 27, fontWeight: "700", letterSpacing: -0.3, color: Palette.ink, marginTop: 22, marginBottom: 6 },
    h4: { fontSize: 18, lineHeight: 24, fontWeight: "700", color: Palette.ink, marginTop: 18, marginBottom: 4 },
    p: { ...body, marginVertical: 8 },

    strong: { fontWeight: "700" },
    em: { fontStyle: "italic" },
    underline: { textDecorationLine: "underline" },
    strike: { textDecorationLine: "line-through" },
    inlineCode: { fontFamily: "Menlo", fontSize: 15, backgroundColor: Palette.inset },
    link: { color: Palette.ink, fontWeight: "700", textDecorationLine: "underline" },

    quote: { marginVertical: 14, paddingLeft: 16, borderLeftWidth: 3, borderLeftColor: Palette.ink },
    quoteText: { ...body, fontStyle: "italic" },

    list: { marginVertical: 8, gap: 6 },
    item: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
    marker: { ...body, width: 16, textAlign: "center", color: Palette.ink },
    numMarker: { width: 26, textAlign: "left", fontWeight: "700" },
    itemText: { ...body, flex: 1 },

    code: { marginVertical: 14, padding: 14, borderRadius: 12, borderCurve: "continuous", backgroundColor: Palette.inset },
    codeText: { fontFamily: "Menlo", fontSize: 13, lineHeight: 20, color: Palette.ink },
});
