import React from "react";
import { Image, Platform, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Button as NativeButton, Host } from "@expo/ui/swift-ui";
import { accessibilityLabel, buttonStyle, frame, glassEffect } from "@expo/ui/swift-ui/modifiers";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ANDROID_DOCK } from "@/components/navigation/android-dock";
import { Palette } from "@/constants/theme";
import { Tappable } from "@/components/ui/kit";

const SIZE = 60;
/** Distance from the bottom edge to the top of the floating tab bar, plus a little air. */
const ABOVE_DOCK = 62;
const ICON = require("@/assets/images/oyvind-icon.png");
const ICON_W = 42;
const ICON_H = ICON_W * (422 / 1023);

/** Round floating button above the dock, bottom right, that opens Øyvind. The glass circle is a native SwiftUI control; Øyvind's face sits on top of it. */
export default function AskButton() {
    const insets = useSafeAreaInsets();
    const open = () => router.push("/chat");

    return (
        <View style={[styles.wrap, { bottom: insets.bottom + (Platform.OS === "android" ? ANDROID_DOCK.height + ANDROID_DOCK.bottom + 12 : ABOVE_DOCK) }]} pointerEvents="box-none">
            {Platform.OS === "ios" ? (
                <>
                    <Host style={styles.host}>
                        <NativeButton
                            onPress={open}
                            modifiers={[
                                buttonStyle("plain"),
                                frame({ width: SIZE, height: SIZE }),
                                glassEffect({ glass: { variant: "regular", interactive: true, tint: Palette.accent }, shape: "circle" }),
                                accessibilityLabel("Spør Øyvind"),
                            ]}
                        >
                            {" "}
                        </NativeButton>
                    </Host>
                    <View style={styles.icon} pointerEvents="none">
                        <Image source={ICON} style={{ width: ICON_W, height: ICON_H }} resizeMode="contain" />
                    </View>
                </>
            ) : (
                <Tappable accessibilityRole="button" accessibilityLabel="Spør Øyvind" onPress={open} style={styles.fallback}>
                    <Image source={ICON} style={{ width: ICON_W, height: ICON_H }} resizeMode="contain" />
                </Tappable>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { position: "absolute", right: 20, width: SIZE, height: SIZE },
    host: { width: SIZE, height: SIZE },
    icon: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
    fallback: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: "center", justifyContent: "center", backgroundColor: Palette.accent },
});
