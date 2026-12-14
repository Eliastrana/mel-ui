import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    FlatList,
    StyleSheet,
    Text,
    View,
    Image,
    NativeScrollEvent,
    NativeSyntheticEvent,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import sanityClient from "@/lib/sanity";

type ImageData = {
    _id: string;
    imageUrl: string;
    photographer: string;
    description: string;
};

const CARD_PADDING = 14;

export default function HomeHero() {
    const [images, setImages] = useState<ImageData[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);

    const heroHeight = 300;

    // ✅ Measure REAL width inside the card (most reliable)
    const [pageWidth, setPageWidth] = useState(0);

    useEffect(() => {
        let cancelled = false;

        async function fetchImages() {
            const query = `*[_type == "frontpageImage"]{
        _id,
        "imageUrl": image.asset->url,
        photographer,
        description
      }`;

            try {
                const data = await sanityClient.fetch<ImageData[]>(query);
                if (!cancelled) {
                    setImages(data ?? []);
                    setCurrentIndex(0);
                }
            } catch (e) {
                console.error("Error fetching frontpage images:", e);
            }
        }

        fetchImages();
        return () => {
            cancelled = true;
        };
    }, []);

    const current = images.length > 0 ? images[currentIndex] : null;

    const onMomentumScrollEnd = useCallback(
        (e: NativeSyntheticEvent<NativeScrollEvent>) => {
            if (!pageWidth) return;
            const x = e.nativeEvent.contentOffset.x;
            const idx = Math.round(x / pageWidth);
            if (idx !== currentIndex) setCurrentIndex(idx);
        },
        [pageWidth, currentIndex]
    );

    const renderItem = useCallback(
        ({ item }: { item: ImageData }) => (
            <View style={{ width: pageWidth, height: heroHeight, overflow: "hidden" }}>
                {item.imageUrl ? (
                    <Image
                        source={{ uri: item.imageUrl }}
                        style={[StyleSheet.absoluteFill, styles.bg]}
                        resizeMode="cover"
                        fadeDuration={0}
                    />
                ) : (
                    <View style={[StyleSheet.absoluteFill, styles.fallback]} />
                )}
            </View>
        ),
        [pageWidth]
    );

    const getItemLayout = useCallback(
        (_: any, index: number) => ({
            length: pageWidth,
            offset: pageWidth * index,
            index,
        }),
        [pageWidth]
    );

    // guard: don't render list until we know exact width
    const canRender = pageWidth > 0;

    return (
        <View style={styles.card}>
            <View
                style={[styles.hero, { height: heroHeight }]}
                onLayout={(e) => {
                    // ✅ inner width of the hero container (rounded)
                    const w = Math.round(e.nativeEvent.layout.width);
                    if (w !== pageWidth) setPageWidth(w);
                }}
            >
                {canRender && (
                    <FlatList
                        data={images}
                        keyExtractor={(item) => item._id}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        bounces={images.length > 1}
                        decelerationRate="fast"

                        // ✅ snapping & layout based on measured width
                        snapToInterval={pageWidth}
                        snapToAlignment="start"
                        disableIntervalMomentum
                        getItemLayout={getItemLayout}

                        // ✅ remove ANY accidental padding/inset that can cause peek
                        contentInsetAdjustmentBehavior="never"
                        contentContainerStyle={{
                            width: pageWidth * Math.max(images.length, 1),
                            paddingHorizontal: 0,
                        }}
                        style={{ width: pageWidth }}

                        onMomentumScrollEnd={onMomentumScrollEnd}
                        renderItem={renderItem}

                        // perf
                        initialNumToRender={1}
                        maxToRenderPerBatch={1}
                        windowSize={3}
                        removeClippedSubviews
                    />
                )}

                <LinearGradient
                    colors={["rgba(0,0,0,0.10)", "rgba(0,0,0,0.35)"]}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                />

                {current && (
                    <View style={styles.credits}>
                        <Text style={styles.creditsText}>
                            {current.description} – Av {current.photographer}
                        </Text>
                    </View>
                )}

                {images.length > 1 && (
                    <View style={styles.dotsWrap} pointerEvents="none">
                        {images.map((img, idx) => (
                            <View
                                key={img._id}
                                style={[styles.dot, idx === currentIndex && styles.dotActive]}
                            />
                        ))}
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 18,
        padding: CARD_PADDING,
        backgroundColor: "rgba(0,0,0,0.0)",
    },
    hero: {
        position: "relative",
        overflow: "hidden",
        borderRadius: 18,
        backgroundColor: "rgba(0,0,0,0.06)",
    },
    bg: {
        transform: [{ scale: 1.02 }],
    },
    fallback: {
        backgroundColor: "rgba(0,0,0,0.08)",
    },
    credits: {
        position: "absolute",
        left: 12,
        top: 12,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 12,
        backgroundColor: "rgba(0,0,0,0.45)",
        maxWidth: "92%",
    },
    creditsText: {
        color: "white",
        fontSize: 12,
        fontWeight: "600",
        opacity: 0.95,
    },
    dotsWrap: {
        position: "absolute",
        bottom: 16,
        left: 0,
        right: 0,
        flexDirection: "row",
        justifyContent: "center",
        gap: 8,
    },
    dot: {
        width: 7,
        height: 7,
        borderRadius: 999,
        backgroundColor: "rgba(255,255,255,0.45)",
    },
    dotActive: {
        backgroundColor: "rgba(255,255,255,0.95)",
        transform: [{ scale: 1.1 }],
    },
});
