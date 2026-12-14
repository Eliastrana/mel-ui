import React from "react";
import { Platform, Pressable, StyleSheet, Text } from "react-native";
import { useT } from "@/lib/i18n";
import { Button as NativeButton, Host } from "@expo/ui/swift-ui";
import { accessibilityLabel as a11y, buttonStyle, foregroundStyle, frame, glassEffect, tint as tintMod } from "@expo/ui/swift-ui/modifiers";

export const BTN_H = 44;

/**
 * A native SwiftUI liquid-glass button that takes the presses itself, so it has the system's own press effect.
 * A round icon button is the same recipe as the close button in the chat (the icon is the button's image, centred).
 * The labelled one is the same, as a capsule with a text.
 */
export default function GlassButton({ label, icon, width, tint, color, onPress, accessibility, scheme }: { label?: string; icon: React.ComponentProps<typeof NativeButton>["systemImage"]; width: number; tint?: string; color: string; onPress?: () => void; accessibility: string; scheme?: "light" | "dark" }) {
    const t = useT();
    if (label) label = t(label);
    if (Platform.OS !== "ios") {
        return (
            <Pressable accessibilityRole="button" accessibilityLabel={accessibility} onPress={onPress} style={[styles.fallback, { width, backgroundColor: tint ?? "#FFFFFF" }]}>
                <Text style={[styles.fallbackText, { color }]}>{label ?? "✕"}</Text>
            </Pressable>
        );
    }
    return (
        <Host style={{ width, height: BTN_H }} colorScheme={scheme}>
            {label ? (
                <NativeButton
                    systemImage={icon}
                    onPress={onPress}
                    modifiers={[buttonStyle("plain"), frame({ width, height: BTN_H }), glassEffect({ glass: { variant: "regular", interactive: true, ...(tint ? { tint } : {}) }, shape: "capsule" }), foregroundStyle(color), a11y(accessibility)]}
                >
                    {label}
                </NativeButton>
            ) : (
                <NativeButton
                    systemImage={icon}
                    onPress={onPress}
                    modifiers={[buttonStyle("plain"), frame({ width, height: BTN_H }), glassEffect({ glass: { variant: "regular", interactive: true }, shape: "circle" }), tintMod(color), a11y(accessibility)]}
                />
            )}
        </Host>
    );
}

const styles = StyleSheet.create({
    fallback: { height: BTN_H, borderRadius: BTN_H / 2, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
    fallbackText: { fontSize: 15, fontWeight: "700" },
});
