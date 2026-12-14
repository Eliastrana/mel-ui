import React, { useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";

const COLORS = ["#0E6B63", "#2FA394", "#E3CB98", "#F2B84B", "#E8806B", "#9FD3C7", "#FFFFFF"];

type Spec = { dx: number; up: number; down: number; size: number; round: boolean; color: string; spin: number; delay: number; dur: number };

function Piece({ s, x, y }: { s: Spec; x: number; y: number }) {
    const t = useSharedValue(0); // 0 → 1 over hele flukten
    const fall = useSharedValue(0);
    const fade = useSharedValue(1);
    React.useEffect(() => {
        t.value = withDelay(s.delay, withTiming(1, { duration: s.dur, easing: Easing.out(Easing.quad) }));
        fall.value = withDelay(s.delay, withSequence(
            withTiming(-s.up, { duration: s.dur * 0.38, easing: Easing.out(Easing.cubic) }),
            withTiming(s.down, { duration: s.dur * 0.62, easing: Easing.in(Easing.quad) }),
        ));
        fade.value = withDelay(s.delay + s.dur * 0.7, withTiming(0, { duration: s.dur * 0.3 }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const style = useAnimatedStyle(() => ({
        opacity: fade.value,
        transform: [{ translateX: s.dx * t.value }, { translateY: fall.value }, { rotate: `${s.spin * t.value}deg` }, { rotateX: `${s.spin * 1.5 * t.value}deg` }],
    }));
    return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x, top: y, width: s.size, height: s.round ? s.size : s.size * 0.55, borderRadius: s.round ? s.size / 2 : 2, backgroundColor: s.color }, style]} />;
}

/** Konfetti som spretter opp fra et punkt og faller ned. Endre `run` for å skyte en ny salve. */
export default function Confetti({ run, x, y, count = 46 }: { run: number; x: number; y: number; count?: number }) {
    const { height } = useWindowDimensions();
    const pieces = useMemo<Spec[]>(() => Array.from({ length: count }, () => ({
        dx: (Math.random() - 0.5) * 320,
        up: 110 + Math.random() * 190,
        down: height * 0.35 + Math.random() * height * 0.25,
        size: 7 + Math.random() * 7,
        round: Math.random() < 0.35,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        spin: (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 540),
        delay: Math.random() * 120,
        dur: 1900 + Math.random() * 1100,
    })), [run, count, height]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!run) return null;
    return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {pieces.map((s, i) => <Piece key={`${run}-${i}`} s={s} x={x} y={y} />)}
        </View>
    );
}
