import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from "react-native-reanimated";
import { Palette } from "@/constants/theme";
import { selectionFeedback } from "@/lib/feedback";
import { useT } from "@/lib/i18n";

const H = 44;
const PAD = 3;

/**
 * A two-or-three way switch in the style of iOS's own segmented control, but tinted in the app's green: a soft track, and a
 * white thumb that slides under the chosen label. (The system control cannot take a colour, so this is drawn.)
 */
export default function Segmented({ options, selectedIndex, onChange, label }: { options: string[]; selectedIndex: number; onChange: (index: number) => void; label?: string }) {
    const t = useT();
    const [width, setWidth] = useState(0);
    const x = useSharedValue(selectedIndex);
    useEffect(() => { x.value = withTiming(selectedIndex, { duration: 220, easing: Easing.out(Easing.cubic) }); }, [selectedIndex, x]);

    const segment = width > 0 ? (width - PAD * 2) / options.length : 0;
    const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * segment }] }));

    return (
        <View style={styles.track} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityRole="radiogroup" accessibilityLabel={label}>
            {segment > 0 ? <Animated.View pointerEvents="none" style={[styles.thumb, { width: segment }, thumb]} /> : null}
            {options.map((o, i) => {
                const on = i === selectedIndex;
                return (
                    <Pressable key={o} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { if (!on) { selectionFeedback(); onChange(i); } }} style={styles.item}>
                        <Text style={[styles.text, on && styles.textOn]} numberOfLines={1}>{t(o)}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    track: { flexDirection: "row", height: H, padding: PAD, borderRadius: H / 2, borderCurve: "continuous", backgroundColor: Palette.accentSoft },
    thumb: { position: "absolute", left: PAD, top: PAD, bottom: PAD, borderRadius: (H - PAD * 2) / 2, borderCurve: "continuous", backgroundColor: "#FFFFFF", shadowColor: "#0B2B29", shadowOpacity: 0.14, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
    item: { flex: 1, alignItems: "center", justifyContent: "center" },
    text: { fontSize: 15, fontWeight: "600", color: Palette.accent, opacity: 0.7 },
    textOn: { fontWeight: "700", opacity: 1 },
});
