import React, { useEffect, useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

type Flake = { x: number; size: number; duration: number; offset: number; sway: number; opacity: number };

function One({ flake, height }: { flake: Flake; height: number }) {
    const t = useSharedValue(0);
    useEffect(() => { t.value = withRepeat(withTiming(1, { duration: flake.duration, easing: Easing.linear }), -1); }, [flake.duration, t]);
    const style = useAnimatedStyle(() => {
        const p = (t.value + flake.offset) % 1;
        return { transform: [{ translateY: p * (height + 40) - 20 }, { translateX: Math.sin(p * Math.PI * 4) * flake.sway }] };
    });
    return <Animated.View style={[styles.flake, { left: flake.x, width: flake.size, height: flake.size, borderRadius: flake.size / 2, opacity: flake.opacity }, style]} />;
}

/** Quietly falling snow behind the quiz. */
export default function Snow({ count = 34 }: { count?: number }) {
    const { width, height } = useWindowDimensions();
    const still = useReducedMotion();
    const flakes = useMemo<Flake[]>(() => Array.from({ length: count }, () => ({
        x: Math.random() * width,
        size: 3 + Math.random() * 6,
        duration: 7000 + Math.random() * 9000,
        offset: Math.random(),
        sway: 6 + Math.random() * 18,
        opacity: 0.2 + Math.random() * 0.45,
    })), [count, width]);
    if (still) return null;
    return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {flakes.map((f, i) => <One key={i} flake={f} height={height} />)}
        </View>
    );
}

const styles = StyleSheet.create({ flake: { position: "absolute", top: 0, backgroundColor: "#fff" } });
