import React, { useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Button as NativeButton, Host, HStack, TextField, type TextFieldRef } from "@expo/ui/swift-ui";
import { accessibilityLabel, buttonStyle, frame, glassEffect, padding, tint } from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";

type Props = { onSend: (text: string) => void; busy: boolean };

/**
 * The input row. On iOS both the text field and the send button are real SwiftUI views (Liquid Glass), the same
 * controls the system uses; elsewhere it falls back to a plain text input and a round button.
 */
export default function Composer({ onSend, busy }: Props) {
    const [text, setText] = useState("");
    const field = useRef<TextFieldRef>(null);
    const [fieldKey, setFieldKey] = useState(0);
    const empty = !text.trim();

    const send = () => {
        const value = text.trim();
        if (!value || busy) return;
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onSend(value);
        setText("");
        // The SwiftUI field is uncontrolled: a new key clears it.
        setFieldKey((k) => k + 1);
    };

    if (Platform.OS !== "ios") {
        return (
            <View style={styles.fallback}>
                <TextInput value={text} onChangeText={setText} placeholder="Spør Øyvind …" placeholderTextColor={Palette.secondary} style={styles.input} multiline returnKeyType="send" onSubmitEditing={send} />
                <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={send} disabled={empty || busy} style={[styles.send, (empty || busy) && { opacity: 0.4 }]}>
                    <Glyph sf="arrow.up" material="arrow-upward" size={18} color={Palette.onAccent} weight="bold" />
                </Pressable>
            </View>
        );
    }

    return (
        <Host matchContents={{ vertical: true }} style={styles.host}>
            <HStack spacing={10} alignment="bottom">
                <TextField
                    key={fieldKey}
                    ref={field}
                    placeholder="Spør Øyvind …"
                    multiline
                    numberOfLines={5}
                    onChangeText={setText}
                    modifiers={[padding({ horizontal: 18, vertical: 12 }), frame({ maxWidth: 2000, minHeight: 46 }), glassEffect({ glass: { variant: "regular", interactive: true }, shape: "capsule" })]}
                />
                <NativeButton
                    systemImage="arrow.up"
                    onPress={send}
                    disabled={empty || busy}
                    modifiers={[buttonStyle("plain"), frame({ width: 46, height: 46 }), glassEffect({ glass: { variant: "regular", interactive: true, tint: empty || busy ? "#B8C4BE" : Palette.accent }, shape: "circle" }), tint("#FFFFFF"), accessibilityLabel("Send spørsmålet")]}
                />
            </HStack>
        </Host>
    );
}

const styles = StyleSheet.create({
    host: { width: "100%" },
    fallback: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
    input: { flex: 1, minHeight: 46, maxHeight: 120, borderRadius: 23, paddingHorizontal: 18, paddingTop: 13, paddingBottom: 13, fontSize: 17, color: Palette.ink, backgroundColor: Palette.surface },
    send: { width: 46, height: 46, borderRadius: 23, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
});
