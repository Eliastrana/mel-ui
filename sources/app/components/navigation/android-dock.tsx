import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { BlurView } from "expo-blur";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Palette } from "@/constants/theme";
import { useT } from "@/lib/i18n";

export const ANDROID_DOCK = { height: 62, side: 16, bottom: 8 };
const INSET = 5;

export const dockTabs = {
    index: { label: "Hjem", icon: "home" },
    nyheter: { label: "Nyheter", icon: "newspaper", tourist: { label: "Opplev", icon: "photo-camera" } },
    "ferga/index": { label: "Ferga", icon: "directions-boat" },
    lokalinfo: { label: "Lokalinfo", icon: "info-outline", tourist: { label: "Turisme", icon: "map" } },
    user: { label: "Profil", icon: "person-outline" },
} as const;

export function AndroidDock({ state, navigation, insets, tourist, camera }: BottomTabBarProps & { tourist?: boolean; camera?: boolean }) {
    const t = useT();
    const routes = state.routes.filter((route) => Object.hasOwn(dockTabs, route.name));
    const selected = routes.findIndex((route) => route.key === state.routes[state.index]?.key);
    const [width, setWidth] = useState(0);
    const tabWidth = Math.max(0, width - INSET * 2) / routes.length;
    const position = useSharedValue(Math.max(selected, 0));

    useEffect(() => {
        if (selected >= 0) position.value = withTiming(selected, { duration: 180, reduceMotion: ReduceMotion.System });
    }, [position, selected]);

    const highlight = useAnimatedStyle(() => ({
        transform: [{ translateX: position.value * tabWidth }],
    }));

    return (
        <View
            style={[styles.dock, { bottom: insets.bottom + ANDROID_DOCK.bottom }]}
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        >
            <View style={styles.glass} pointerEvents="none">
                <BlurView tint="light" intensity={30} experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
                <View style={styles.tint} />
            </View>
            {selected >= 0 && width > 0 && <Animated.View pointerEvents="none" style={[styles.highlight, { width: tabWidth }, highlight]} />}
            {routes.map((route, index) => {
                const tab = dockTabs[route.name as keyof typeof dockTabs] as { label: string; icon: React.ComponentProps<typeof MaterialIcons>["name"]; tourist?: { label: string; icon: React.ComponentProps<typeof MaterialIcons>["name"] } };
                const { label: rawLabel, icon } = tourist && tab.tourist && (route.name !== "nyheter" || camera) ? tab.tourist : tab;
                const label = t(rawLabel);
                const focused = index === selected;
                const color = focused ? Palette.accent : Palette.ink;
                return (
                    <Pressable
                        key={route.key}
                        accessibilityRole="tab"
                        accessibilityLabel={label}
                        accessibilityState={{ selected: focused }}
                        onPress={() => {
                            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                            if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
                        }}
                        onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
                        style={styles.tab}
                    >
                        <MaterialIcons name={icon} size={23} color={color} />
                        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, { color }]}>{label}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    dock: {
        position: "absolute", left: ANDROID_DOCK.side, right: ANDROID_DOCK.side,
        height: ANDROID_DOCK.height, borderRadius: ANDROID_DOCK.height / 2,
        flexDirection: "row", padding: INSET, elevation: 7, backgroundColor: "rgba(249,252,250,0.72)",
    },
    glass: { ...StyleSheet.absoluteFillObject, borderRadius: ANDROID_DOCK.height / 2, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.9)" },
    tint: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(248,252,250,0.48)" },
    highlight: { position: "absolute", left: INSET, top: INSET, bottom: INSET, borderRadius: 26, backgroundColor: Palette.accentSoft },
    tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2 },
    label: { fontSize: 11, fontWeight: "600", paddingHorizontal: 2 },
});
