import React, { useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Host, Picker } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";

export type DropdownOption = { id: string; label: string };

/** A dropdown: the native menu picker on iOS, a simple sheet list elsewhere. */
export default function DropdownField({ options, value, onChange, placeholder }: { options: DropdownOption[]; value?: string | null; onChange: (id: string) => void; placeholder: string }) {
    const [open, setOpen] = useState(false);
    const index = options.findIndex((o) => o.id === value);

    if (Platform.OS === "ios") {
        return (
            <View style={styles.row}>
                <Host style={styles.host}>
                    <Picker
                        variant="menu"
                        color={Palette.accent}
                        options={[placeholder, ...options.map((o) => o.label)]}
                        selectedIndex={index + 1}
                        onOptionSelected={({ nativeEvent }) => { if (nativeEvent.index > 0) onChange(options[nativeEvent.index - 1].id); }}
                        modifiers={[frame({ maxWidth: 10000, alignment: "leading" })]}
                    />
                </Host>
            </View>
        );
    }

    return (
        <>
            <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={[styles.row, styles.fallback]}>
                <Text style={[styles.fallbackText, index < 0 && { color: Palette.secondary }]}>{index >= 0 ? options[index].label : placeholder}</Text>
                <Glyph sf="chevron.up.chevron.down" material="unfold-more" size={16} color={Palette.secondary} />
            </Pressable>
            <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
                <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
                    <View style={styles.sheet}>
                        <ScrollView>
                            {options.map((o) => (
                                <Pressable key={o.id} onPress={() => { onChange(o.id); setOpen(false); }} style={styles.item}>
                                    <Text style={[styles.itemText, o.id === value && { color: Palette.accent, fontWeight: "700" }]}>{o.label}</Text>
                                </Pressable>
                            ))}
                        </ScrollView>
                    </View>
                </Pressable>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    row: { backgroundColor: Palette.surface, borderRadius: 24, paddingHorizontal: 12, minHeight: 52, justifyContent: "center" },
    host: { height: 44, width: "100%" },
    fallback: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
    fallbackText: { fontSize: 16, color: Palette.ink },
    backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center", padding: 24 },
    sheet: { backgroundColor: Palette.surface, borderRadius: 20, maxHeight: "70%", paddingVertical: 6 },
    item: { paddingHorizontal: 18, paddingVertical: 14 },
    itemText: { fontSize: 16, color: Palette.ink },
});
