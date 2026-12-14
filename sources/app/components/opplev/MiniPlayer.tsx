import React, { useEffect } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { BlurView } from "expo-blur";
import Animated, { Easing, FadeOut, SlideInDown, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import GlassButton from "@/components/ui/GlassButton";
import { Tappable, cardShadow } from "@/components/ui/kit";
import { stopPlayer, togglePlay, usePlayer } from "@/lib/opplev/player";

const BTN = 44;

/** Rund knapp i avspilleren: native glass på iOS, ellers en vanlig sirkel. Spill/pause og X har samme størrelse. */
function RoundButton({ sf, material, label, onPress, accent }: { sf: string; material: React.ComponentProps<typeof Glyph>["material"]; label: string; onPress: () => void; accent?: boolean }) {
    if (Platform.OS === "ios") {
        return <GlassButton icon={sf as any} width={BTN} color={accent ? Palette.accent : Palette.ink} onPress={onPress} accessibility={label} />;
    }
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.fallbackBtn, accent && { backgroundColor: Palette.accent }]} hitSlop={6}>
            <Glyph sf={sf as any} material={material} size={20} color={accent ? Palette.onAccent : Palette.ink} />
        </Tappable>
    );
}

/** Liten avspillerlinje, som i Musikk-appen: uskarpt materiale, bilde, tittel og to runde knapper. Trykk åpner fullskjerm. */
export default function MiniPlayer({ bottom = 16, right = 16 }: { bottom?: number; right?: number }) {
    const p = usePlayer();
    // Flytter seg mykt når siden endrer plassen den skal ligge på (f.eks. ved siden av Øyvind-knappen på forsiden).
    const b = useSharedValue(bottom);
    const r = useSharedValue(right);
    useEffect(() => {
        // Rolig glidning uten sprett.
        const cfg = { duration: 260, easing: Easing.out(Easing.cubic) };
        b.value = withTiming(bottom, cfg);
        r.value = withTiming(right, cfg);
    }, [bottom, right, b, r]);
    const pos = useAnimatedStyle(() => ({ bottom: b.value, right: r.value }));
    if (!p.loc) return null;
    const pct = p.duration > 0 ? Math.min(1, p.position / p.duration) : 0;
    const open = () => router.push("/opplev/spiller");
    const content = (
        <>
            {/* Hele baren åpner fullskjerm, men knappene ligger oppå som søsken og tar sine egne trykk. */}
            <Pressable accessibilityRole="button" accessibilityLabel={`${p.loc.title}, åpne avspiller`} onPress={open} style={StyleSheet.absoluteFill} />
            {p.loc.imageUrl ? <Image source={{ uri: p.loc.imageUrl }} style={styles.art} contentFit="cover" pointerEvents="none" /> : <View pointerEvents="none" style={[styles.art, { backgroundColor: Palette.accentSoft }]} />}
            <View pointerEvents="none" style={{ flex: 1 }}>
                <Text style={styles.kicker}>Opplev Øya</Text>
                <Text style={styles.title} numberOfLines={1}>{p.loc.title}</Text>
            </View>
            <RoundButton sf={p.playing ? "pause.fill" : "play.fill"} material={p.playing ? "pause" : "play-arrow"} label={p.playing ? "Pause" : "Spill av"} onPress={togglePlay} accent />
            <RoundButton sf="xmark" material="close" label="Lukk avspiller" onPress={stopPlayer} />
        </>
    );
    return (
        <Animated.View pointerEvents="box-none" style={[styles.wrap, pos]} entering={SlideInDown.duration(300).easing(Easing.out(Easing.cubic))} exiting={FadeOut.duration(180)}>
            <View style={[styles.shadow, cardShadow]}>
                {Platform.OS === "ios" ? (
                    <BlurView tint="systemChromeMaterialLight" intensity={95} style={styles.bar}>{content}</BlurView>
                ) : (
                    <View style={[styles.bar, { backgroundColor: Palette.surface }]}>{content}</View>
                )}
                <View pointerEvents="none" style={styles.track}><View style={[styles.fill, { width: `${pct * 100}%` }]} /></View>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrap: { position: "absolute", left: 16 },
    shadow: { borderRadius: 30, borderCurve: "continuous", overflow: "hidden" },
    bar: { flexDirection: "row", alignItems: "center", gap: 10, height: 60, paddingHorizontal: 8, borderRadius: 30, borderCurve: "continuous", overflow: "hidden" },
    art: { width: 44, height: 44, borderRadius: 14, borderCurve: "continuous" },
    kicker: { fontSize: 12, fontWeight: "600", color: Palette.secondary },
    title: { fontSize: 16, fontWeight: "700", color: Palette.ink },
    fallbackBtn: { width: BTN, height: BTN, borderRadius: BTN / 2, backgroundColor: Palette.inset, alignItems: "center", justifyContent: "center" },
    track: { position: "absolute", left: 18, right: 18, bottom: 0, height: 3, borderRadius: 2, backgroundColor: "rgba(15,47,45,0.10)", overflow: "hidden" },
    fill: { height: 3, backgroundColor: Palette.accent },
});
