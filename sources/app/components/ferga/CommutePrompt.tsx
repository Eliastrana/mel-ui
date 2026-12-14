import React from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Extrapolation, interpolate, runOnJS, useAnimatedReaction, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Palette } from "@/constants/theme";
import GlassButton, { BTN_H } from "@/components/ui/GlassButton";
import { useAuth } from "@/components/auth/AuthProvider";
import { selectionFeedback } from "@/lib/feedback";
import { useCommute } from "@/lib/commute";
import { useVisitor } from "@/lib/visitor";

const WIDTH = 150;

/**
 * Top left of the ferry screen: asks the user to make their commute, so the alerts become theirs. A native glass button with
 * an icon, shown only to someone who is signed in and has no commute yet. Like the notices button it leaves when the sheet
 * is pulled all the way up.
 */
export default function CommutePrompt({ sheetIndex, preview }: { sheetIndex: SharedValue<number>; preview?: boolean }) {
    const { user } = useAuth();
    const { commute, ready } = useCommute();
    const { visitor } = useVisitor();
    const insets = useSafeAreaInsets();
    const [covered, setCovered] = React.useState(false);
    useAnimatedReaction(() => sheetIndex.value > 1.75, (now, before) => { if (now !== before) runOnJS(setCovered)(now); });
    const away = useAnimatedStyle(() => ({ opacity: interpolate(sheetIndex.value, [1.5, 1.9], [1, 0], Extrapolation.CLAMP) }));
    if (!preview && (!user || !ready || commute || visitor !== "daily")) return null;
    return (
        <Animated.View style={[styles.box, { top: insets.top + 8 }, away]} pointerEvents={covered ? "none" : "box-none"}>
            <GlassButton label="Pendlerute" icon="clock.badge.checkmark.fill" width={WIDTH} tint="#D9ECE4" color={Palette.accent} onPress={() => { selectionFeedback(); router.push("/user/commute"); }} accessibility="Lag din pendlerute for å få varsler om avgangene dine" />
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    box: { position: "absolute", left: 16, width: WIDTH, height: BTN_H },
});
