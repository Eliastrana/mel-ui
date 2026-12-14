import { Image } from "expo-image";
import React, { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";

import Glyph from "@/components/ui/Glyph";
import { Chip, Tappable } from "@/components/ui/kit";
import { Palette } from "@/constants/theme";
import { pdfBuilderPalettes, type PdfImagePlacement, type PdfImageSize } from "@/lib/pdfBuilder/model";
import { ownImageUri, presetThumbnail, type PresetImage } from "@/lib/pdfBuilder/storage";

const PLACEMENTS: { id: PdfImagePlacement; label: string }[] = [
    { id: "top", label: "Øverst" },
    { id: "background", label: "Bakgrunn" },
    { id: "centered", label: "Under tekst" },
];

const SIZES: { id: PdfImageSize; label: string }[] = [
    { id: "small", label: "Lite" },
    { id: "medium", label: "Middels" },
    { id: "large", label: "Stort" },
];

export function ColorPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
    return (
        <View style={styles.colors}>
            {pdfBuilderPalettes.map((palette) => {
                const on = value === palette.id;
                return (
                    <Tappable key={palette.id} accessibilityRole="button" accessibilityLabel={palette.name} accessibilityState={{ selected: on }} onPress={() => onChange(palette.id)} style={[styles.color, on && styles.selected]}>
                        <View style={[styles.swatch, { backgroundColor: palette.accentSoft }]}>
                            <View style={{ flex: 1, backgroundColor: palette.accent }} />
                            <View style={{ flex: 1 }} />
                        </View>
                        <Text style={styles.colorName}>{palette.name}</Text>
                    </Tappable>
                );
            })}
        </View>
    );
}

/** The island pictures, the user's own photo, and how the chosen one is placed. */
export function PicturePicker({ presets, value, placement, size, onSelect, onPickOwn, onPlacement, onSize }: {
    presets: PresetImage[];
    value: string | null;
    /** null when the picture has been moved by hand. */
    placement: PdfImagePlacement | null;
    size: PdfImageSize | null;
    onSelect: (ref: string | null) => void;
    onPickOwn: () => Promise<void>;
    onPlacement: (placement: PdfImagePlacement) => void;
    onSize: (size: PdfImageSize) => void;
}) {
    // The draft can hold a preset before the list has arrived.
    const known = presets.some((item) => item.ref === value);
    const current = value?.startsWith("preset:") && !known ? [{ ref: value, label: "Valgt bilde", thumbnail: presetThumbnail(value) }] : [];

    // A large photo takes a few seconds to open and shrink.
    const [busy, setBusy] = useState(false);
    const pickOwn = () => {
        setBusy(true);
        void onPickOwn().finally(() => setBusy(false));
    };
    const own = value?.startsWith("file:") ? ownImageUri(value) : null;

    return (
        <View style={{ gap: 10 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pictures}>
                <Tappable accessibilityRole="button" accessibilityState={{ selected: !value }} onPress={() => onSelect(null)} style={[styles.picture, styles.tile, !value && styles.selected]}>
                    <Text style={styles.tileText}>Uten bilde</Text>
                </Tappable>
                <Tappable accessibilityRole="button" accessibilityLabel="Velg eget bilde" accessibilityState={{ selected: !!own, busy }} disabled={busy} onPress={pickOwn} style={[styles.picture, styles.tile, !!own && styles.selected]}>
                    {own ? <Image source={{ uri: own }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
                    {busy ? (
                        <ActivityIndicator color={Palette.accent} />
                    ) : (
                        <View style={own ? styles.badge : styles.prompt}>
                            <Glyph sf="photo.badge.plus" material="add-photo-alternate" size={own ? 16 : 24} color={Palette.accent} />
                            <Text style={styles.tileText}>{own ? "Bytt" : "Velg eget"}</Text>
                        </View>
                    )}
                </Tappable>
                {[...current, ...presets].map((item) => (
                    <Tappable key={item.ref} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ selected: value === item.ref }} onPress={() => onSelect(item.ref)} style={[styles.picture, value === item.ref && styles.selected]}>
                        <Image source={{ uri: item.thumbnail }} style={styles.image} contentFit="cover" />
                    </Tappable>
                ))}
            </ScrollView>
            {value ? (
                <>
                    <View style={styles.chips}>
                        {PLACEMENTS.map((item) => <Chip key={item.id} label={item.label} selected={placement === item.id} onPress={() => onPlacement(item.id)} />)}
                    </View>
                    {placement !== "background" ? (
                        <View style={styles.chips}>
                            {SIZES.map((item) => <Chip key={item.id} label={item.label} selected={size === item.id} onPress={() => onSize(item.id)} />)}
                        </View>
                    ) : null}
                </>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    colors: { flexDirection: "row", gap: 8 },
    color: { flex: 1, alignItems: "center", gap: 6, padding: 6, borderRadius: 14, borderCurve: "continuous", backgroundColor: Palette.surface, borderWidth: 2, borderColor: "transparent" },
    swatch: { flexDirection: "row", alignSelf: "stretch", height: 34, borderRadius: 9, overflow: "hidden" },
    colorName: { fontSize: 13, fontWeight: "600", color: Palette.ink },
    selected: { borderColor: Palette.accent },
    pictures: { gap: 8 },
    picture: { width: 86, height: 86, borderRadius: 14, borderCurve: "continuous", overflow: "hidden", borderWidth: 2, borderColor: "transparent" },
    image: { width: "100%", height: "100%" },
    tile: { alignItems: "center", justifyContent: "center", gap: 4, backgroundColor: Palette.surface },
    tileText: { fontSize: 12, fontWeight: "600", color: Palette.accent, textAlign: "center" },
    prompt: { alignItems: "center", gap: 4 },
    badge: { position: "absolute", bottom: 4, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: Palette.surface },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
