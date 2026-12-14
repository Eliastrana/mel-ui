import React, { useEffect, useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

const COLORS = ["#F94144", "#F3722C", "#F9C74F", "#90BE6D", "#43AA8B", "#4D9DE0", "#B565D8", "#FF8FAB"];
const DURATION = 4200;
const GRAVITY = 1100;
const DRAG = 1.1;

type Piece = { side: 1 | -1; v: number; a: number; w: number; h: number; color: string; spin: number; phase: number; wobble: number; round: boolean };

/** One piece, a pure function of time: shot up from a corner, slowed by the air, then falling with a flutter. */
function Bit({ p, t, w, h }: { p: Piece; t: SharedValue<number>; w: number; h: number }) {
    const style = useAnimatedStyle(() => {
        const s = (t.value * DURATION) / 1000;
        const vx = p.side * p.v * Math.cos(p.a);
        const vy = -p.v * Math.sin(p.a);
        const x0 = p.side === 1 ? -10 : w + 10;
        const y0 = h * 0.78;
        const x = x0 + (vx * (1 - Math.exp(-DRAG * s))) / DRAG + Math.sin(s * 5 + p.phase) * p.wobble;
        const y = y0 + vy * s + 0.5 * GRAVITY * s * s * 0.55;
        return {
            opacity: t.value > 0.78 ? Math.max(0, 1 - (t.value - 0.78) / 0.22) : 1,
            transform: [{ translateX: x }, { translateY: y }, { rotate: `${s * p.spin}deg` }, { rotateX: `${s * p.spin * 0.7}deg` }],
        };
    });
    return <Animated.View style={[styles.bit, { width: p.w, height: p.h, backgroundColor: p.color, borderRadius: p.round ? p.w / 2 : 2 }, style]} />;
}

/** A burst of confetti over the whole screen. Bump `burst` to fire it again; it does not catch touches. */
export default function Confetti({ burst, count = 90, colors = COLORS }: { burst: number; count?: number; colors?: string[] }) {
    const { width, height } = useWindowDimensions();
    const t = useSharedValue(1);
    const pieces = useMemo<Piece[]>(() => (burst > 0 ? Array.from({ length: count }, (_, i) => ({
        side: i % 2 === 0 ? 1 : -1,
        v: 700 + Math.random() * 700,
        a: ((50 + Math.random() * 35) * Math.PI) / 180,
        w: 6 + Math.random() * 6,
        h: 9 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        spin: (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 600),
        phase: Math.random() * Math.PI * 2,
        wobble: 4 + Math.random() * 14,
        round: Math.random() < 0.25,
    })) : []), [burst, count, colors]);

    useEffect(() => {
        if (burst < 1) return;
        t.value = 0;
        t.value = withTiming(1, { duration: DURATION, easing: Easing.linear });
    }, [burst, t]);

    if (burst < 1) return null;
    return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {pieces.map((p, i) => <Bit key={`${burst}-${i}`} p={p} t={t} w={width} h={height} />)}
        </View>
    );
}

const styles = StyleSheet.create({
    bit: { position: "absolute", top: 0, left: 0 },
});
