import React, { useCallback, useState } from "react";
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette } from "@/constants/theme";
import { urlFor } from "@/lib/sanityImageUrl";
import { Tappable } from "@/components/ui/kit";
import Glyph from "@/components/ui/Glyph";

export const openExternal = (url: string) => WebBrowser.openBrowserAsync(url, { controlsColor: Palette.accent }).catch(() => {});

/** Sanity image refs look like `image-<id>-<w>x<h>-<ext>`; use them to reserve the right height. */
function aspectFromRef(ref?: string): number | undefined {
    const m = ref?.match(/-(\d+)x(\d+)-/);
    return m ? Number(m[1]) / Number(m[2]) : undefined;
}

// ---------- video helpers (mirrors the web renderer) ----------

function youtubeId(url: string): string | null {
    try {
        const u = new URL(url);
        if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
        if (u.hostname.includes("youtube.com")) {
            if (u.pathname.startsWith("/embed/")) return u.pathname.split("/")[2] ?? null;
            return u.searchParams.get("v");
        }
    } catch {}
    return null;
}

/** A page we can open natively that actually plays the video. */
function watchUrl(url: string): string {
    const id = youtubeId(url);
    if (id) return `https://www.youtube.com/watch?v=${id}`;
    try {
        const u = new URL(url);
        if (u.hostname.includes("player.vimeo.com")) return `https://vimeo.com/${u.pathname.split("/").filter(Boolean).pop()}`;
    } catch {}
    return url;
}

function thumbFor(url?: string): string | undefined {
    const id = url ? youtubeId(url) : null;
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : undefined;
}

export function parseIframe(code: string) {
    const tag = code.match(/<iframe[\s\S]*?>/i)?.[0] ?? code;
    const attr = (name: string) => tag.match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, "i"))?.[1] ?? null;
    let src = attr("src");
    if (src?.startsWith("//")) src = `https:${src}`;
    return { src, title: attr("title") };
}

function hostOf(url: string) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

// ---------- blocks ----------

function PlayBadge() {
    return (
        <View style={styles.playBadge}>
            <Glyph sf="play.fill" material="play-arrow" size={26} color="#fff" />
        </View>
    );
}

export function Caption({ children }: { children?: string }) {
    return children ? <Text style={styles.caption}>{children}</Text> : null;
}

/** Tap-to-zoom image: opens a full-screen viewer with native pinch zoom. */
/** Sanity CDN filenames end in `-<w>x<h>.<ext>`. */
export function aspectFromUrl(url?: string | null): number | undefined {
    const m = url?.match(/-(\d+)x(\d+)\.[a-z]+(?:\?|$)/i);
    return m ? Number(m[1]) / Number(m[2]) : undefined;
}

export function ZoomImage({ uri, aspect, fullAspect, caption, alt, style, hint }: { uri: string; aspect: number; fullAspect?: number; caption?: string; alt?: string; style?: any; /** A small pill in the bottom right corner, e.g. "Trykk for fullskjerm". */ hint?: string }) {
    const [open, setOpen] = useState(false);
    const insets = useSafeAreaInsets();
    return (
        <View>
            <Tappable haptic={false} accessibilityRole="imagebutton" accessibilityLabel={alt || "Vis bildet i full størrelse"} onPress={() => setOpen(true)}>
                <Image source={{ uri }} style={[styles.image, { aspectRatio: aspect }, style]} contentFit="cover" transition={150} />
                {hint ? (
                    <View style={styles.hint} pointerEvents="none">
                        <Glyph sf="arrow.up.left.and.arrow.down.right" material="fullscreen" size={13} weight="semibold" color="#fff" />
                        <Text style={styles.hintText}>{hint}</Text>
                    </View>
                ) : null}
            </Tappable>
            <Caption>{caption}</Caption>

            <Modal visible={open} animationType="fade" presentationStyle="fullScreen" onRequestClose={() => setOpen(false)} statusBarTranslucent>
                <View style={styles.viewer}>
                    <ScrollView maximumZoomScale={4} minimumZoomScale={1} centerContent contentContainerStyle={styles.viewerContent} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}>
                        <Image source={{ uri }} style={{ width: "100%", aspectRatio: fullAspect ?? aspect }} contentFit="contain" />
                    </ScrollView>
                    <Pressable accessibilityRole="button" accessibilityLabel="Lukk" hitSlop={12} onPress={() => setOpen(false)} style={[styles.close, { top: insets.top + 12 }]}>
                        <Glyph sf="xmark" material="close" size={18} color="#fff" />
                    </Pressable>
                </View>
            </Modal>
        </View>
    );
}

export function ImageBlock({ value }: { value: any }) {
    const ref: string | undefined = value?.asset?._ref;
    if (!ref && !value?.asset?.url) return null;
    const uri = urlFor(value).width(1400).fit("max").auto("format").url();
    return (
        <View style={styles.figure}>
            <ZoomImage uri={uri} aspect={aspectFromRef(ref) ?? 4 / 3} alt={value.alt} caption={value.caption || value.alt} />
        </View>
    );
}

/** Tile that opens a video / embed in the system in-app browser (SFSafariViewController / Custom Tabs). */
function MediaTile({ thumb, title, subtitle, onPress, dark = true }: { thumb?: string; title: string; subtitle?: string; onPress: () => void; dark?: boolean }) {
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={`Spill av ${title}`} onPress={onPress} style={[styles.tile, dark && { backgroundColor: Palette.ink }]}>
            {thumb ? <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
            <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.25)" }]} />
            <PlayBadge />
            <View style={styles.tileLabel}>
                <Text style={styles.tileTitle} numberOfLines={1}>{title}</Text>
                {subtitle ? <Text style={styles.tileSub} numberOfLines={1}>{subtitle}</Text> : null}
            </View>
        </Tappable>
    );
}

export function VideoBlock({ value }: { value: any }) {
    const target: string | undefined = value?.url || value?.fileUrl;
    if (!target) return null;
    const url = value.url ? watchUrl(value.url) : target;
    return (
        <View style={styles.figure}>
            <MediaTile thumb={thumbFor(value.url)} title={value.caption || "Se video"} subtitle={hostOf(url)} onPress={() => openExternal(url)} />
        </View>
    );
}

export function EmbedBlock({ value }: { value: any }) {
    const { src, title } = parseIframe(value?.iframeCode || "");
    if (!src) return null;
    const label = value?.title || title || "Innebygd innhold";
    return (
        <View style={styles.figure}>
            <Tappable accessibilityRole="link" accessibilityLabel={label} onPress={() => openExternal(watchUrl(src))} style={styles.embed}>
                <View style={styles.embedIcon}><Glyph sf="safari" material="open-in-new" size={22} color={Palette.accent} /></View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.embedTitle} numberOfLines={2}>{label}</Text>
                    <Text style={styles.embedHost}>{hostOf(src)}</Text>
                </View>
                <Glyph sf="chevron.right" material="chevron-right" size={16} color={Palette.secondary} />
            </Tappable>
        </View>
    );
}

export function GalleryBlock({ value }: { value: any }) {
    const items: any[] = value?.items ?? [];
    const { width } = useWindowDimensions();
    const [page, setPage] = useState(0);
    const [w, setW] = useState(0);
    const pageW = w || Math.min(width, 680) - 40;

    const onEnd = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (pageW) setPage(Math.round(e.nativeEvent.contentOffset.x / pageW));
    }, [pageW]);

    if (!items.length) return null;
    const current = items[page];

    return (
        <View style={styles.figure} onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}>
            {value.title ? <Text style={styles.galleryTitle}>{value.title}</Text> : null}
            <FlatList
                data={items}
                keyExtractor={(i) => i._key}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={onEnd}
                style={styles.gallery}
                renderItem={({ item }) => {
                    const url: string | undefined = item.fileUrl || item.url;
                    const thumb = item.posterUrl || thumbFor(item.url) || (item.asset ? urlFor(item).width(1200).url() : undefined);
                    return (
                        <View style={{ width: pageW }}>
                            {url ? (
                                <MediaTile thumb={thumb} title={item.caption || "Se video"} onPress={() => openExternal(item.url ? watchUrl(item.url) : url)} />
                            ) : thumb ? (
                                <Image source={{ uri: thumb }} style={styles.tile} contentFit="cover" />
                            ) : null}
                        </View>
                    );
                }}
            />
            {items.length > 1 ? (
                <View style={styles.dots}>
                    {items.map((i, idx) => <View key={i._key} style={[styles.dot, idx === page && styles.dotActive]} />)}
                </View>
            ) : null}
            <Caption>{current?.caption}</Caption>
        </View>
    );
}

const styles = StyleSheet.create({
    figure: { marginVertical: 14 },
    image: { width: "100%", borderRadius: 16, borderCurve: "continuous", backgroundColor: Palette.inset },
    hint: { position: "absolute", right: 14, bottom: 14, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, height: 32, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.55)" },
    hintText: { fontSize: 13, fontWeight: "600", color: "#fff" },
    caption: { marginTop: 8, fontSize: 13, lineHeight: 18, color: Palette.secondary },
    viewer: { flex: 1, backgroundColor: "#000" },
    viewerContent: { flexGrow: 1, justifyContent: "center" },
    close: { position: "absolute", right: 16, width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.2)" },
    tile: { width: "100%", aspectRatio: 16 / 9, borderRadius: 16, borderCurve: "continuous", overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: Palette.inset },
    playBadge: { width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.55)" },
    tileLabel: { position: "absolute", left: 14, right: 14, bottom: 12 },
    tileTitle: { color: "#fff", fontSize: 15, fontWeight: "600" },
    tileSub: { color: "rgba(255,255,255,0.75)", fontSize: 12, marginTop: 2 },
    embed: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 16, borderCurve: "continuous", backgroundColor: Palette.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: Palette.border },
    embedIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: Palette.accentSoft },
    embedTitle: { fontSize: 16, fontWeight: "600", color: Palette.ink },
    embedHost: { fontSize: 13, color: Palette.secondary, marginTop: 2 },
    galleryTitle: { fontSize: 18, fontWeight: "700", color: Palette.ink, marginBottom: 10 },
    gallery: { borderRadius: 16, overflow: "hidden" },
    dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 10 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Palette.border },
    dotActive: { backgroundColor: Palette.accent },
});
