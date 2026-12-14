import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";


import { ColorPicker, PicturePicker } from "@/components/pdf-builder/pickers";
import Glyph from "@/components/ui/Glyph";
import { Button, Chip, Tappable } from "@/components/ui/kit";
import { Palette } from "@/constants/theme";
import { pdfBuilderTemplates, type PdfBuilderAppearance, type PdfBuilderTemplate } from "@/lib/pdfBuilder/model";
import { pickImage, type PresetImage } from "@/lib/pdfBuilder/storage";

/** Templates, colours, picture and logo. */
export default function DesignSheet({ visible, onClose, appearance, onAppearance, presets, customTemplates, onApplyTemplate, onSaveTemplate, onDeleteTemplate }: {
    visible: boolean;
    onClose: () => void;
    appearance: PdfBuilderAppearance;
    onAppearance: (change: Partial<PdfBuilderAppearance>) => void;
    presets: PresetImage[];
    customTemplates: PdfBuilderTemplate[];
    onApplyTemplate: (template: PdfBuilderTemplate) => void;
    onSaveTemplate: (name: string) => void;
    onDeleteTemplate: (id: string) => void;
}) {
    const [name, setName] = useState("");

    const pick = async (kind: "photo" | "logo") => {
        try {
            const ref = await pickImage(kind);
            if (!ref) return;
            if (kind === "logo") onAppearance({ logoImageUrl: ref });
            else onAppearance({ backgroundImageUrl: ref, focus: { x: 50, y: 50 } });
        } catch (error: any) {
            console.warn("[PdfBuilder] picture:", error);
            Alert.alert("Kunne ikke åpne bildet", String(error?.message ?? "Prøv et annet bilde."));
        }
    };

    const apply = (template: PdfBuilderTemplate) =>
        Alert.alert(`Bruke malen «${template.name}»?`, "Teksten på arket erstattes.", [
            { text: "Avbryt", style: "cancel" },
            { text: "Bruk malen", onPress: () => onApplyTemplate(template) },
        ]);

    const save = () => {
        if (!name.trim()) return;
        onSaveTemplate(name.trim());
        setName("");
    };

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.sheet} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <View style={styles.header}>
                    <Text style={styles.title}>Utforming</Text>
                    <Tappable accessibilityRole="button" onPress={onClose} hitSlop={10}>
                        <Text style={styles.done}>Ferdig</Text>
                    </Tappable>
                </View>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <Section title="Maler">
                        <View style={styles.wrap}>
                            {pdfBuilderTemplates.map((t) => <Chip key={t.id} label={t.name} onPress={() => apply(t)} />)}
                        </View>
                        {customTemplates.map((t) => (
                            <View key={t.id} style={styles.row}>
                                <Tappable accessibilityRole="button" onPress={() => apply(t)} style={{ flex: 1 }}>
                                    <Text style={styles.rowText}>{t.name}</Text>
                                </Tappable>
                                <Tappable accessibilityRole="button" accessibilityLabel={`Slett malen ${t.name}`} onPress={() => onDeleteTemplate(t.id)} hitSlop={12}>
                                    <Glyph sf="trash" material="delete" size={18} color="#B3261E" />
                                </Tappable>
                            </View>
                        ))}
                        <View style={styles.save}>
                            <TextInput value={name} onChangeText={setName} placeholder="Navn på egen mal" placeholderTextColor={Palette.secondary} maxLength={60} returnKeyType="done" onSubmitEditing={save} style={styles.input} />
                            <Button variant="soft" label="Lagre" onPress={save} disabled={!name.trim()} />
                        </View>
                    </Section>

                    <Section title="Farger">
                        <ColorPicker value={appearance.paletteId} onChange={(paletteId) => onAppearance({ paletteId })} />
                    </Section>

                    <Section title="Bilde">
                        <PicturePicker
                            presets={presets}
                            value={appearance.backgroundImageUrl}
                            placement={appearance.photo ? null : appearance.imagePlacement}
                            size={appearance.photo ? null : appearance.imageSize}
                            onSelect={(backgroundImageUrl) => onAppearance(backgroundImageUrl ? { backgroundImageUrl, focus: { x: 50, y: 50 } } : { backgroundImageUrl: null, photo: null })}
                            onPickOwn={() => pick("photo")}
                            onPlacement={(imagePlacement) => onAppearance({ imagePlacement, photo: null })}
                            onSize={(imageSize) => onAppearance({ imageSize, photo: null })}
                        />
                        {appearance.backgroundImageUrl ? (
                            <Text style={styles.hint}>{appearance.imagePlacement === "background" ? "Dra på arket for å velge utsnittet." : "Dra bildet på arket for å flytte det. Dra i hjørnet for å endre størrelsen."}</Text>
                        ) : null}
                    </Section>

                    <Section title="Logo">
                        <View style={styles.row}>
                            <Text style={[styles.rowText, { flex: 1 }]}>Vis «Meløya» eller logo</Text>
                            <Switch value={appearance.showLogo} onValueChange={(showLogo) => onAppearance({ showLogo })} trackColor={{ true: Palette.accent }} style={{ alignSelf: "center" }} />
                        </View>
                        {appearance.showLogo ? (
                            <View style={styles.wrap}>
                                <Chip label="Velg egen logo" onPress={() => void pick("logo")} />
                                {appearance.logoImageUrl ? <Chip label="Bruk «Meløya»" onPress={() => onAppearance({ logoImageUrl: null })} /> : null}
                            </View>
                        ) : null}
                    </Section>
                </ScrollView>
            </KeyboardAvoidingView>
        </Modal>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <View style={{ gap: 10 }}>
            <Text style={styles.label}>{title}</Text>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    sheet: { flex: 1, backgroundColor: Palette.background },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 16 },
    title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5, color: Palette.ink },
    done: { fontSize: 17, fontWeight: "700", color: Palette.accent },
    content: { padding: 20, paddingTop: 4, paddingBottom: 48, gap: 26 },
    label: { fontSize: 14, fontWeight: "600", color: Palette.secondary, marginLeft: 4 },
    wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    row: { minHeight: 50, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, borderRadius: 16, borderCurve: "continuous", backgroundColor: Palette.surface },
    rowText: { fontSize: 16, color: Palette.ink },
    save: { flexDirection: "row", gap: 8 },
    input: { flex: 1, minHeight: 50, borderRadius: 25, backgroundColor: Palette.surface, paddingHorizontal: 18, fontSize: 16, color: Palette.ink },
    hint: { fontSize: 13, lineHeight: 18, color: Palette.secondary, marginLeft: 4 },
});
