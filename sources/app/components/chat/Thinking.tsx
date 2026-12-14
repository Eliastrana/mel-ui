import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { Palette } from "@/constants/theme";

function Dot({ delay }: { delay: number }) {
    const t = useSharedValue(0);
    useEffect(() => {
        t.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 420, easing: Easing.inOut(Easing.quad) })), -1));
    }, [delay, t]);
    const style = useAnimatedStyle(() => ({ opacity: 0.25 + t.value * 0.75, transform: [{ translateY: -3 * t.value }] }));
    return <Animated.View style={[styles.dot, style]} />;
}

/** Three softly pulsing dots with a short label, shown while the assistant looks things up. */
export default function Thinking() {
    return (
        <Animated.View entering={FadeIn.duration(250)} style={styles.row} accessibilityLabel="Øyvind søker">
            <View style={styles.dots}><Dot delay={0} /><Dot delay={140} /><Dot delay={280} /></View>
            <Text style={styles.text}>Søker på Meløya …</Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
    dots: { flexDirection: "row", alignItems: "center", gap: 5 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Palette.accent },
    text: { fontSize: 15, color: Palette.secondary },
});
