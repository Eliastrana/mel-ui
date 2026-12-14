import React from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { Palette, Radius } from "@/constants/theme";
import { selectionFeedback } from "@/lib/feedback";

/** Pressable with haptic tick + subtle native-feeling press state. */
export function Tappable({ onPress, style, children, haptic = true, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; haptic?: boolean }) {
    return (
        <Pressable
            {...rest}
            onPress={(e) => {
                if (haptic) selectionFeedback();
                onPress?.(e);
            }}
            style={({ pressed }) => [style, pressed && { opacity: 0.7, transform: [{ scale: 0.985 }] }]}
        >
            {children}
        </Pressable>
    );
}

type ButtonProps = {
    label: string;
    onPress: () => void;
    variant?: "primary" | "soft" | "plain";
    icon?: React.ReactNode;
    loading?: boolean;
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
};

/** Capsule button, the iOS 26 look: full radius, 50pt tall, continuous curve. */
export function Button({ label, onPress, variant = "primary", icon, loading = false, disabled = false, style }: ButtonProps) {
    const fg = variant === "primary" ? Palette.onAccent : Palette.accent;
    const unavailable = disabled || loading;
    return (
        <Tappable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled: unavailable, busy: loading }}
            disabled={unavailable}
            onPress={onPress}
            style={[styles.button, variant === "primary" && styles.buttonPrimary, variant === "soft" && styles.buttonSoft, unavailable && { opacity: 0.5 }, style]}
        >
            {loading ? <ActivityIndicator color={fg} /> : icon}
            <Text style={[styles.buttonLabel, { color: fg }]}>{label}</Text>
        </Tappable>
    );
}

/** Selectable capsule, used for category filters. */
export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
    return (
        <Tappable accessibilityRole="button" accessibilityState={{ selected: !!selected }} onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
            <Text style={[styles.chipLabel, selected && { color: Palette.onAccent }]}>{label}</Text>
        </Tappable>
    );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
    return (
        <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
            {action && onAction ? (
                <Tappable accessibilityRole="button" hitSlop={10} onPress={onAction}>
                    <Text style={styles.sectionAction}>{action}</Text>
                </Tappable>
            ) : null}
        </View>
    );
}

export const cardShadow: ViewStyle = Platform.select<ViewStyle>({
    ios: { shadowColor: Palette.deep, shadowOpacity: 0.035, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
    default: { elevation: 2 },
}) as ViewStyle;

const styles = StyleSheet.create({
    button: { minHeight: 50, paddingHorizontal: 22, borderRadius: 999, borderCurve: "continuous", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    buttonPrimary: { backgroundColor: Palette.accent },
    buttonSoft: { backgroundColor: Palette.accentSoft },
    buttonLabel: { fontSize: 16, fontWeight: "600" },
    chip: { paddingHorizontal: 16, height: 38, borderRadius: 999, borderCurve: "continuous", backgroundColor: Palette.surface, justifyContent: "center", borderWidth: StyleSheet.hairlineWidth, borderColor: Palette.border },
    chipSelected: { backgroundColor: Palette.accent, borderColor: Palette.accent },
    chipLabel: { fontSize: 14, fontWeight: "600", color: Palette.ink },
    sectionHeader: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
    sectionTitle: { fontSize: 22, fontWeight: "700", letterSpacing: -0.5, color: Palette.ink },
    sectionAction: { fontSize: 15, fontWeight: "600", color: Palette.accent },
});

export { Radius };
