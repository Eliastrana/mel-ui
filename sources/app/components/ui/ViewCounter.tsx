import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { Palette } from "@/constants/theme";
import { incrementViews, subscribeViewCount } from "@/lib/views";
import { dateLocale } from "@/lib/i18n";

const GREEN = "#22C55E";

/** Live view count with a pulsing green dot, like the website's ViewCounter. */
export default function ViewCounter({ counterId, increment = [] }: { counterId: string; increment?: string[] }) {
    const [count, setCount] = useState(0);
    const key = increment.join("|");

    useEffect(() => subscribeViewCount(counterId, setCount), [counterId]);
    useEffect(() => {
        if (key) void incrementViews(key.split("|"), `counted:${counterId}`);
    }, [key, counterId]);

    const pulse = useSharedValue(0);
    useEffect(() => {
        pulse.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false);
    }, [pulse]);
    const ring = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 1.6 }] }));

    return (
        <View style={styles.row} accessibilityLabel={`${count} visninger`}>
            <View style={styles.dotWrap}>
                <Animated.View style={[styles.ring, ring]} />
                <View style={styles.dot} />
            </View>
            <Text style={styles.text}>{count.toLocaleString(dateLocale())} visninger</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
    dotWrap: { width: 10, height: 10, alignItems: "center", justifyContent: "center" },
    ring: { position: "absolute", width: 10, height: 10, borderRadius: 5, backgroundColor: GREEN },
    dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: GREEN },
    text: { fontSize: 14, fontWeight: "500", color: Palette.ink, fontVariant: ["tabular-nums"] },
});
