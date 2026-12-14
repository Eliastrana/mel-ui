import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import Glyph from "@/components/ui/Glyph";
import { Tappable } from "@/components/ui/kit";
import { Palette } from "@/constants/theme";

export type Format = { block: string; active: string[]; size: number | null };

const BLOCKS = [
    { tag: "h1", label: "Tittel" },
    { tag: "h2", label: "Overskrift" },
    { tag: "h3", label: "Ingress" },
    { tag: "p", label: "Tekst" },
    { tag: "blockquote", label: "Boks" },
];

const TOGGLES = [
    { command: "bold", label: "Fet", sf: "bold", material: "format-bold" },
    { command: "italic", label: "Kursiv", sf: "italic", material: "format-italic" },
    { command: "underline", label: "Understrek", sf: "underline", material: "format-underlined" },
    { command: "strikeThrough", label: "Gjennomstrek", sf: "strikethrough", material: "strikethrough-s" },
    { command: "insertUnorderedList", label: "Punktliste", sf: "list.bullet", material: "format-list-bulleted", bodyOnly: true },
    { command: "insertOrderedList", label: "Nummerert liste", sf: "list.number", material: "format-list-numbered", bodyOnly: true },
    { command: "justifyLeft", label: "Venstrestill", sf: "text.alignleft", material: "format-align-left" },
    { command: "justifyCenter", label: "Midtstill", sf: "text.aligncenter", material: "format-align-center" },
    { command: "justifyRight", label: "Høyrestill", sf: "text.alignright", material: "format-align-right" },
] as const;

const TEXT_COLORS = [
    { value: "#111111", label: "Svart" },
    { value: "#ffffff", label: "Hvit" },
    { value: "#b42318", label: "Rød" },
    { value: "#1d4f91", label: "Blå" },
    { value: "#2e6b3a", label: "Grønn" },
];

/** Two rows above the keyboard: what the line is, then how it looks. */
export default function Toolbar({ editing, field, format, textScale, atLimit, wholePage, onCommand, onTextScale, onWholePage, onDesign }: {
    editing: boolean;
    field: "body" | "footer";
    format: Format;
    textScale: number;
    atLimit: boolean;
    wholePage: boolean;
    onCommand: (name: string, value?: string) => void;
    onTextScale: (scale: number) => void;
    onWholePage: () => void;
    onDesign: () => void;
}) {
    const marked = editing && format.size !== null;
    const inFooter = field === "footer";

    // With text marked, only that text changes. Otherwise the whole page does.
    const step = (change: 1 | -1) => {
        if (marked) return onCommand("fontSize", String(Math.min(7, Math.max(1, format.size! + change))));
        const next = Math.round((textScale + change * 0.1) * 10) / 10;
        onTextScale(Math.min(2, Math.max(0.5, next)));
    };

    const sizeControls = (
        <View style={styles.size}>
            <Key label={marked ? "Mindre markert tekst" : "Mindre tekst"} disabled={marked ? format.size! <= 1 : textScale <= 0.5} onPress={() => step(-1)}>
                <Text style={styles.keyText}>A−</Text>
            </Key>
            <Text style={styles.percent}>{marked ? "Markert" : `${Math.round(textScale * 100)} %`}</Text>
            <Key label={marked ? "Større markert tekst" : "Større tekst"} disabled={marked ? format.size! >= 7 : atLimit || textScale >= 2} onPress={() => step(1)}>
                <Text style={styles.keyText}>A+</Text>
            </Key>
        </View>
    );

    if (!editing) {
        return (
            <View style={[styles.bar, styles.idle]}>
                <Tappable accessibilityRole="button" onPress={onDesign} style={styles.design}>
                    <Glyph sf="paintpalette.fill" material="palette" size={18} color={Palette.onAccent} />
                    <Text style={styles.designText}>Utforming</Text>
                </Tappable>
                {sizeControls}
            </View>
        );
    }

    return (
        <View style={styles.bar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.row}>
                <Key label="Skjul tastaturet" onPress={() => onCommand("done")}>
                    <Glyph sf="keyboard.chevron.compact.down" material="keyboard-hide" size={20} color={Palette.accent} />
                </Key>
                <Key label={wholePage ? "Forstørr teksten" : "Vis hele siden"} onPress={onWholePage}>
                    <Glyph sf={wholePage ? "plus.magnifyingglass" : "minus.magnifyingglass"} material={wholePage ? "zoom-in" : "zoom-out"} size={20} color={Palette.accent} />
                </Key>
                <Key label="Angre" onPress={() => onCommand("undo")}>
                    <Glyph sf="arrow.uturn.backward" material="undo" size={18} color={Palette.ink} />
                </Key>
                <Key label="Gjør om" onPress={() => onCommand("redo")}>
                    <Glyph sf="arrow.uturn.forward" material="redo" size={18} color={Palette.ink} />
                </Key>
                {BLOCKS.map((block) => {
                    const on = !inFooter && format.block === block.tag;
                    return (
                        <Key key={block.tag} label={block.label} active={on} disabled={inFooter} onPress={() => onCommand("block", block.tag)}>
                            <Text style={[styles.keyText, on && { color: Palette.onAccent }]}>{block.label}</Text>
                        </Key>
                    );
                })}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.row}>
                {sizeControls}
                {TOGGLES.map((toggle) => {
                    const on = format.active.includes(toggle.command);
                    return (
                        <Key key={toggle.command} label={toggle.label} active={on} disabled={inFooter && "bodyOnly" in toggle} onPress={() => onCommand(toggle.command)}>
                            <Glyph sf={toggle.sf} material={toggle.material} size={18} color={on ? Palette.onAccent : Palette.ink} />
                        </Key>
                    );
                })}
                {TEXT_COLORS.map((color) => (
                    <Key key={color.value} label={`Tekstfarge: ${color.label}`} onPress={() => onCommand("foreColor", color.value)}>
                        <View style={[styles.dot, { backgroundColor: color.value }]} />
                    </Key>
                ))}
                <Key label="Fjern formatering" onPress={() => onCommand("removeFormat")}>
                    <Glyph sf="eraser" material="format-clear" size={18} color={Palette.ink} />
                </Key>
            </ScrollView>
        </View>
    );
}

function Key({ label, onPress, active = false, disabled = false, children }: { label: string; onPress: () => void; active?: boolean; disabled?: boolean; children: React.ReactNode }) {
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active, disabled }} disabled={disabled} onPress={onPress} style={[styles.key, active && styles.keyOn, disabled && { opacity: 0.35 }]}>
            {children}
        </Tappable>
    );
}

const styles = StyleSheet.create({
    bar: { backgroundColor: Palette.surface, paddingVertical: 6, gap: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border },
    idle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingTop: 10 },
    row: { alignItems: "center", gap: 4, paddingHorizontal: 8 },
    key: { minWidth: 40, height: 40, paddingHorizontal: 9, borderRadius: 11, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
    keyOn: { backgroundColor: Palette.accent },
    keyText: { fontSize: 15, fontWeight: "600", color: Palette.ink },
    size: { flexDirection: "row", alignItems: "center" },
    percent: { minWidth: 56, textAlign: "center", fontSize: 13, color: Palette.secondary, fontVariant: ["tabular-nums"] },
    dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: Palette.secondary },
    design: { flexDirection: "row", alignItems: "center", gap: 8, height: 46, paddingHorizontal: 20, borderRadius: 23, backgroundColor: Palette.accent },
    designText: { fontSize: 16, fontWeight: "700", color: Palette.onAccent },
});
