import React, { useEffect, useRef, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import type { TransportMode } from "@/lib/transport";

export const MODE_ORDER: TransportMode[] = ["boat", "ferry", "bus"];

/**
 * The three services side by side. Swiping sideways moves them with the finger, settles on the nearest one when
 * released (a flick carries it onwards) and then reports the new choice. Tapping the segmented control slides the same way.
 *
 * Vertical movement is left to the scroll view and the sheet: the swipe only starts once the finger has moved sideways.
 */
export default function ModePager({ mode, onModeChange, renderPage }: { mode: TransportMode; onModeChange: (mode: TransportMode) => void; renderPage: (mode: TransportMode) => React.ReactNode }) {
    const index = MODE_ORDER.indexOf(mode);
    const [width, setWidth] = useState(0);
    const [heights, setHeights] = useState<Partial<Record<TransportMode, number>>>({});

    const x = useSharedValue(0);
    const begin = useSharedValue(0);
    const w = useSharedValue(0);
    const lastIndex = useRef(index);
    // A swipe animates by itself, so the change it causes must not start a second animation.
    const driven = useRef(false);

    useEffect(() => {
        w.value = width;
        x.value = -index * width;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [width]);

    useEffect(() => {
        if (lastIndex.current === index) return;
        lastIndex.current = index;
        if (driven.current) { driven.current = false; return; }
        x.value = withTiming(-index * w.value, { duration: 280, easing: Easing.out(Easing.cubic) });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [index]);

    const commit = (next: number) => {
        if (next === lastIndex.current) return;
        driven.current = true;
        onModeChange(MODE_ORDER[next]);
    };

    const pan = Gesture.Pan()
        .activeOffsetX([-14, 14])
        .failOffsetY([-12, 12])
        .onBegin(() => { begin.value = x.value; })
        .onUpdate((e) => {
            const min = -(MODE_ORDER.length - 1) * w.value;
            let raw = begin.value + e.translationX;
            // Past the first or last page it gives way slowly, like a scroll view.
            if (raw > 0) raw = raw * 0.3;
            else if (raw < min) raw = min + (raw - min) * 0.3;
            x.value = raw;
        })
        .onEnd((e) => {
            if (w.value === 0) return;
            const from = Math.round(-begin.value / w.value);
            const projected = x.value + e.velocityX * 0.18;
            const wanted = Math.round(-projected / w.value);
            const next = Math.max(0, Math.min(MODE_ORDER.length - 1, Math.max(from - 1, Math.min(from + 1, wanted))));
            x.value = withSpring(-next * w.value, { velocity: e.velocityX, damping: 30, stiffness: 300, mass: 1 });
            runOnJS(commit)(next);
        });

    const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

    const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
    const onPageLayout = (m: TransportMode) => (e: LayoutChangeEvent) => {
        const h = Math.round(e.nativeEvent.layout.height);
        setHeights((prev) => (prev[m] === h ? prev : { ...prev, [m]: h }));
    };

    return (
        <GestureDetector gesture={pan}>
            <View onLayout={onLayout} style={{ overflow: "hidden", height: heights[mode] }}>
                <Animated.View style={[{ flexDirection: "row", alignItems: "flex-start", width: width * MODE_ORDER.length }, slide]}>
                    {MODE_ORDER.map((m) => (
                        <View key={m} onLayout={onPageLayout(m)} style={{ width }} importantForAccessibility={m === mode ? "auto" : "no-hide-descendants"} accessibilityElementsHidden={m !== mode}>
                            {renderPage(m)}
                        </View>
                    ))}
                </Animated.View>
            </View>
        </GestureDetector>
    );
}
