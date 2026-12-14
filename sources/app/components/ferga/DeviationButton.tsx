import React, { useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import GlassButton, { BTN_H } from "@/components/ui/GlassButton";
import Animated, { Easing, Extrapolation, interpolate, runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { selectionFeedback } from "@/lib/feedback";
import { useFerryDeviations, type FerryDeviation } from "@/lib/ferryDeviations";

const PILL_W = 118; // the "Varsler" button
const CROSS = 44; // the close button is a circle
const WARN = "#9A6A12"; // the alert colour: text and icons
const ALERT_BG = "#F7E9C8"; // the alert colour: the whole screen it opens into
const ALERT_BUTTON = "#F3DC9A"; // the same colour a little stronger, for the glass button
const MONTHS = ["jan.", "feb.", "mars", "apr.", "mai", "juni", "juli", "aug.", "sep.", "okt.", "nov.", "des."];
/** "2026-12-31T19:48:00" -> "31. des." (the text is already Oslo time) */
const day = (s: string) => `${Number(s.slice(8, 10))}. ${MONTHS[Number(s.slice(5, 7)) - 1]}`;

/**
 * "Avviksmeldinger og avlysninger" for the ferry. A small button in the top right corner of the screen, which goes away
 * when the sheet is pulled all the way up. Tapping it unfolds the button into a full screen in the alert colour, and the
 * button turns into a cross that folds it back. Shows nothing when there are no messages.
 */
export default function DeviationButton({ sheetIndex, preview }: { sheetIndex: SharedValue<number>; preview?: FerryDeviation[] }) {
    const items = useFerryDeviations(preview);
    const insets = useSafeAreaInsets();
    const { width: W, height: H } = useWindowDimensions();
    const [shown, setShown] = useState(false); // the full screen is up (or on its way)
    const [covered, setCovered] = useState(false); // the sheet is pulled all the way up
    const p = useSharedValue(0); // 0 = the button, 1 = the full screen

    // The button sits in the corner of the map; the sheet, pulled fully up, covers the map, so the button leaves with it.
    useAnimatedReaction(() => sheetIndex.value > 1.75, (now, before) => { if (now !== before) runOnJS(setCovered)(now); });
    const away = useAnimatedStyle(() => ({ opacity: interpolate(sheetIndex.value, [1.5, 1.9], [1, 0], Extrapolation.CLAMP) }));

    const pillLeft = W - 16 - PILL_W;
    const crossLeft = W - 16 - CROSS;
    const top = insets.top + 8;

    const open = () => { selectionFeedback(); setShown(true); p.value = withTiming(1, { duration: 460, easing: Easing.out(Easing.cubic) }); };
    const close = () => { selectionFeedback(); p.value = withTiming(0, { duration: 340, easing: Easing.inOut(Easing.cubic) }, (done) => { if (done) runOnJS(setShown)(false); }); };

    // The button grows from its own place to the whole screen.
    const growing = useAnimatedStyle(() => ({
        left: interpolate(p.value, [0, 1], [pillLeft, 0]),
        top: interpolate(p.value, [0, 1], [top, 0]),
        width: interpolate(p.value, [0, 1], [PILL_W, W]),
        height: interpolate(p.value, [0, 1], [BTN_H, H]),
        borderRadius: interpolate(p.value, [0, 1], [BTN_H / 2, 0]),
    }));
    const content = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0.55, 1], [0, 1], Extrapolation.CLAMP), transform: [{ translateY: interpolate(p.value, [0.4, 1], [14, 0], Extrapolation.CLAMP) }] }));
    // The "Varsler" button fades out as the cross fades in, in the corner where the button was.
    const pillOut = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0, 0.35], [1, 0], Extrapolation.CLAMP) }));
    const crossIn = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0.3, 0.8], [0, 1], Extrapolation.CLAMP), transform: [{ rotate: `${interpolate(p.value, [0.3, 1], [-90, 0], Extrapolation.CLAMP)}deg` }] }));

    if (!items.length) return null;

    return (
        <>
            {!shown ? (
                <Animated.View style={[styles.floating, { top, left: pillLeft, width: PILL_W }, away]} pointerEvents={covered ? "none" : "box-none"}>
                    <GlassButton label="Varsler" icon="exclamationmark.triangle.fill" width={PILL_W} tint={ALERT_BUTTON} color={WARN} onPress={open} accessibility={`Varsler, avviksmeldinger og avlysninger, ${items.length}`} />
                </Animated.View>
            ) : null}

            <Modal visible={shown} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
                <Animated.View style={[styles.grow, growing]} />
                <Animated.View style={[StyleSheet.absoluteFill, content]} pointerEvents="box-none">
                    <ScrollView contentContainerStyle={{ paddingTop: top + 2, paddingBottom: insets.bottom + 40, paddingHorizontal: 20 }} showsVerticalScrollIndicator={false}>
                        <Text style={styles.heading} accessibilityRole="header">Avviksmeldinger og avlysninger</Text>
                        {items.map((d, i) => (
                            <View key={d.id} style={[styles.notice, i > 0 && styles.noticeRule]}>
                                <Text style={styles.title}>{d.title}</Text>
                                {d.text ? <Text style={styles.text}>{d.text}</Text> : null}
                                <Text style={styles.meta}>Lagt ut {day(d.created)} · gjelder til {day(d.until)}</Text>
                            </View>
                        ))}
                    </ScrollView>
                </Animated.View>
                {/* The button of the corner, fading into a cross in the same place, so it seems to be one button. */}
                <Animated.View style={[styles.floating, { top, left: pillLeft, width: PILL_W }, pillOut]} pointerEvents="none">
                    <GlassButton label="Varsler" icon="exclamationmark.triangle.fill" width={PILL_W} tint={ALERT_BUTTON} color={WARN} accessibility="Varsler" />
                </Animated.View>
                <Animated.View style={[styles.floating, { top, left: crossLeft, width: CROSS }, crossIn]}>
                    <GlassButton icon="xmark" width={CROSS} color={Palette.ink} onPress={close} accessibility="Lukk meldingene" />
                </Animated.View>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    floating: { position: "absolute", height: BTN_H },
    grow: { position: "absolute", backgroundColor: ALERT_BG, overflow: "hidden" },
    heading: { fontFamily: "Redaction-Bold", fontSize: 36, lineHeight: 40, letterSpacing: -0.7, color: Palette.ink, paddingRight: CROSS + 20, marginBottom: 22 },
    notice: { gap: 10, paddingVertical: 18 },
    noticeRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(154,106,18,0.4)" },
    title: { fontSize: 24, lineHeight: 29, fontWeight: "800", letterSpacing: -0.4, color: Palette.ink },
    text: { fontSize: 19, lineHeight: 27, color: Palette.ink },
    meta: { fontSize: 14, color: WARN, fontWeight: "600" },
});
