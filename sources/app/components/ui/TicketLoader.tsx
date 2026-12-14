import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { Palette } from "@/constants/theme";

/** A ticket that floats while a light sweeps across it: shown while a ticket or payment is being checked. */
export default function TicketLoader({ label, background = Palette.background, color = Palette.secondary }: { label: string; background?: string; color?: string }) {
    const still = useReducedMotion();
    const float = useSharedValue(0);
    const sweep = useSharedValue(0);
    const ring = useSharedValue(0);
    useEffect(() => {
        if (still) return;
        float.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true);
        sweep.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.cubic) }), -1, false);
        ring.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1, false);
    }, [still, float, sweep, ring]);
    const ticket = useAnimatedStyle(() => ({ transform: [{ translateY: 4 - float.value * 10 }, { rotate: `${-6 + float.value * 8}deg` }] }));
    const light = useAnimatedStyle(() => ({ transform: [{ translateX: -60 + sweep.value * 180 }, { rotate: "18deg" }] }));
    const pulse = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - ring.value), transform: [{ scale: 0.6 + ring.value * 0.9 }] }));
    return (
        <View style={styles.wrap} accessible accessibilityRole="progressbar" accessibilityLabel={label}>
            <View style={styles.stage}>
                <Animated.View style={[styles.ring, pulse]} />
                <Animated.View style={[styles.ticket, ticket]}>
                    <View style={styles.stub}>
                        <View style={[styles.bar, { width: 46 }]} />
                        <View style={[styles.bar, { width: 30, opacity: 0.6 }]} />
                        <View style={[styles.bar, { width: 38, opacity: 0.6 }]} />
                    </View>
                    <View style={styles.perforation}>{Array.from({ length: 6 }, (_, i) => <View key={i} style={styles.dash} />)}</View>
                    <View style={styles.code}>{[1, 1, 0, 1, 0, 1, 1, 0, 1].map((on, i) => <View key={i} style={[styles.pixel, !on && { opacity: 0.2 }]} />)}</View>
                    <Animated.View style={[styles.light, light]} />
                    <View style={[styles.notch, { top: -9, backgroundColor: background }]} />
                    <View style={[styles.notch, { bottom: -9, backgroundColor: background }]} />
                </Animated.View>
            </View>
            <View style={styles.labelRow}>
                <Text style={[styles.label, { color }]}>{label}</Text>
                {[0, 1, 2].map((i) => <Dot key={i} index={i} color={color} still={still} />)}
            </View>
        </View>
    );
}

function Dot({ index, color, still }: { index: number; color: string; still: boolean }) {
    const y = useSharedValue(0);
    useEffect(() => {
        if (still) return;
        y.value = withDelay(index * 160, withRepeat(withSequence(withTiming(-5, { duration: 260 }), withTiming(0, { duration: 260 }), withTiming(0, { duration: 360 })), -1));
    }, [still, index, y]);
    const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
    return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
    wrap: { alignItems: "center", gap: 18 },
    stage: { width: 180, height: 130, alignItems: "center", justifyContent: "center" },
    ring: { position: "absolute", width: 130, height: 130, borderRadius: 65, backgroundColor: Palette.accentSoft },
    ticket: { width: 144, height: 82, borderRadius: 16, backgroundColor: Palette.accent, flexDirection: "row", alignItems: "center", overflow: "hidden" },
    stub: { width: 78, paddingLeft: 14, gap: 7 },
    bar: { height: 7, borderRadius: 4, backgroundColor: Palette.onAccent },
    perforation: { height: "100%", justifyContent: "space-evenly", paddingVertical: 8 },
    dash: { width: 2, height: 6, borderRadius: 1, backgroundColor: Palette.onAccent, opacity: 0.5 },
    code: { width: 36, marginLeft: 13, flexDirection: "row", flexWrap: "wrap", gap: 3 },
    pixel: { width: 10, height: 10, borderRadius: 2.5, backgroundColor: Palette.onAccent },
    light: { position: "absolute", left: 0, top: -30, width: 22, height: 140, backgroundColor: "rgba(255,255,255,0.28)" },
    notch: { position: "absolute", left: 70, width: 18, height: 18, borderRadius: 9 },
    labelRow: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
    label: { fontSize: 17, fontWeight: "600", marginRight: 2 },
    dot: { width: 4, height: 4, borderRadius: 2, marginBottom: 4 },
});
