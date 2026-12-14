import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Modal, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import * as ImageManipulator from "expo-image-manipulator";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { Tappable } from "@/components/ui/kit";

const MAX_ZOOM = 6;
/** The saved picture: square and big enough for any screen the avatar is shown on. */
const OUTPUT = 1024;

type Picture = { uri: string; width: number; height: number };

/**
 * Full-screen cropper for a square picture. Drag to move, pinch to zoom, rotate in quarter turns. The round cut-out shows
 * what the avatar will look like; the file saved is the square behind it, scaled to 1024 px and compressed.
 */
export default function PhotoCropper({ source, onCancel, onDone }: { source: Picture | null; onCancel: () => void; onDone: (uri: string) => void }) {
    const { width: screenW } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const view = Math.min(screenW - 32, 420); // the square the crop is taken from

    const [pic, setPic] = useState<Picture | null>(source);
    const [busy, setBusy] = useState(false);

    // How far the picture is scaled so that its short side exactly fills the square, before any zoom.
    const fit = pic ? view / Math.min(pic.width, pic.height) : 1;

    const zoom = useSharedValue(1);
    const zoomStart = useSharedValue(1);
    const x = useSharedValue(0);
    const y = useSharedValue(0);
    const xStart = useSharedValue(0);
    const yStart = useSharedValue(0);
    const pw = useSharedValue(1);
    const ph = useSharedValue(1);
    const fitV = useSharedValue(1);
    const box = useSharedValue(view);

    const reset = useCallback(() => {
        zoom.value = withTiming(1); x.value = withTiming(0); y.value = withTiming(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        setPic(source);
        zoom.value = 1; x.value = 0; y.value = 0;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [source]);

    useEffect(() => {
        pw.value = pic?.width ?? 1; ph.value = pic?.height ?? 1; fitV.value = fit; box.value = view;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pic, fit, view]);

    // The picture must always cover the square: the offset is limited to what is left over on each side.
    const clamp = (z: number, ox: number, oy: number) => {
        "worklet";
        const maxX = Math.max(0, (pw.value * fitV.value * z - box.value) / 2);
        const maxY = Math.max(0, (ph.value * fitV.value * z - box.value) / 2);
        return { x: Math.min(maxX, Math.max(-maxX, ox)), y: Math.min(maxY, Math.max(-maxY, oy)) };
    };

    const pan = Gesture.Pan()
        .minPointers(1)
        .maxPointers(2)
        .onStart(() => { xStart.value = x.value; yStart.value = y.value; })
        .onUpdate((e) => {
            const c = clamp(zoom.value, xStart.value + e.translationX, yStart.value + e.translationY);
            x.value = c.x; y.value = c.y;
        });
    const pinch = Gesture.Pinch()
        .onStart(() => { zoomStart.value = zoom.value; })
        .onUpdate((e) => {
            const z = Math.min(MAX_ZOOM, Math.max(1, zoomStart.value * e.scale));
            zoom.value = z;
            const c = clamp(z, x.value, y.value);
            x.value = c.x; y.value = c.y;
        });
    const gesture = Gesture.Simultaneous(pan, pinch);

    const imageStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: x.value }, { translateY: y.value }, { scale: zoom.value }],
    }));

    const rotate = async () => {
        if (!pic || busy) return;
        setBusy(true);
        try {
            const r = await ImageManipulator.manipulateAsync(pic.uri, [{ rotate: 90 }], { compress: 0.92, format: ImageManipulator.SaveFormat.JPEG });
            setPic({ uri: r.uri, width: r.width, height: r.height });
            zoom.value = 1; x.value = 0; y.value = 0;
        } finally { setBusy(false); }
    };

    const confirm = async () => {
        if (!pic || busy) return;
        setBusy(true);
        try {
            const k = fit * zoom.value;                // screen points per picture pixel
            const side = Math.min(pic.width, pic.height, view / k);
            const originX = Math.max(0, Math.min(pic.width - side, (pic.width * k / 2 - x.value - view / 2) / k));
            const originY = Math.max(0, Math.min(pic.height - side, (pic.height * k / 2 - y.value - view / 2) / k));
            const r = await ImageManipulator.manipulateAsync(
                pic.uri,
                [{ crop: { originX: Math.round(originX), originY: Math.round(originY), width: Math.round(side), height: Math.round(side) } }, { resize: { width: Math.min(OUTPUT, Math.round(side)) } }],
                { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
            );
            onDone(r.uri);
        } finally { setBusy(false); }
    };

    return (
        <Modal visible={!!source} animationType="slide" presentationStyle="fullScreen" onRequestClose={onCancel} statusBarTranslucent>
            <GestureHandlerRootView style={styles.root}>
                <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
                    <Tappable accessibilityRole="button" onPress={onCancel} hitSlop={10}><Text style={styles.barText}>Avbryt</Text></Tappable>
                    <Text style={styles.title}>Flytt og zoom</Text>
                    <Tappable accessibilityRole="button" onPress={confirm} hitSlop={10} disabled={busy}><Text style={[styles.barText, styles.done]}>Bruk</Text></Tappable>
                </View>

                <View style={styles.stage}>
                    {pic ? (
                        <GestureDetector gesture={gesture}>
                            <View style={[styles.window, { width: view, height: view }]}>
                                <Animated.View style={[{ width: pic.width * fit, height: pic.height * fit }, imageStyle]}>
                                    <Image source={{ uri: pic.uri }} style={StyleSheet.absoluteFill} contentFit="fill" />
                                </Animated.View>
                            </View>
                        </GestureDetector>
                    ) : null}

                    {/* Everything outside the round cut-out is dimmed, so the avatar can be judged as it will look. */}
                    <View pointerEvents="none" style={[styles.maskHost, { width: view, height: view }]}>
                        <View style={[styles.mask, { width: view + 2 * MASK, height: view + 2 * MASK, borderRadius: (view + 2 * MASK) / 2, left: -MASK, top: -MASK }]} />
                        <View style={[styles.square, { width: view, height: view }]} />
                    </View>
                </View>

                <View style={[styles.tools, { paddingBottom: insets.bottom + 18 }]}>
                    <Tappable accessibilityRole="button" accessibilityLabel="Roter bildet" onPress={rotate} disabled={busy} style={styles.tool}>
                        <Glyph sf="rotate.right" material="rotate-right" size={22} color="#fff" />
                        <Text style={styles.toolText}>Roter</Text>
                    </Tappable>
                    <Tappable accessibilityRole="button" accessibilityLabel="Tilbakestill zoom og posisjon" onPress={reset} disabled={busy} style={styles.tool}>
                        <Glyph sf="arrow.counterclockwise" material="restart-alt" size={22} color="#fff" />
                        <Text style={styles.toolText}>Tilbakestill</Text>
                    </Tappable>
                </View>

                {busy ? <View style={styles.busy}><ActivityIndicator color="#fff" size="large" /></View> : null}
            </GestureHandlerRootView>
        </Modal>
    );
}

const MASK = 700;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: "#000" },
    bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 12 },
    barText: { fontSize: 17, color: "#fff" },
    done: { fontWeight: "700", color: "#9FE0D2" },
    title: { fontSize: 17, fontWeight: "700", color: "#fff" },
    stage: { flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
    window: { overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: "#111" },
    maskHost: { position: "absolute", overflow: "visible" },
    mask: { position: "absolute", borderWidth: MASK, borderColor: "rgba(0,0,0,0.62)" },
    square: { position: "absolute", left: 0, top: 0, borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.5)" },
    tools: { flexDirection: "row", justifyContent: "center", gap: 36, paddingTop: 14 },
    tool: { alignItems: "center", gap: 6, minWidth: 80 },
    toolText: { fontSize: 13, fontWeight: "600", color: "#fff" },
    busy: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center" },
});
