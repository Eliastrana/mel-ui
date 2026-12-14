import { useHeaderHeight } from "@react-navigation/elements";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ColorPicker, PicturePicker } from "@/components/pdf-builder/pickers";
import { Button, Tappable } from "@/components/ui/kit";
import { Palette } from "@/constants/theme";
import { buildDocument, defaultAppearance, pdfBuilderPalettes, pdfBuilderTemplates, type PdfSetupInput } from "@/lib/pdfBuilder/model";
import { fetchPresetImages, loadDraft, pickImage, saveDraft, type PresetImage } from "@/lib/pdfBuilder/storage";

const HINTS: Record<string, string> = {
    poster: "Tom linje gir nytt avsnitt. Linjer som starter med - blir punktliste.",
    "info-sheet": "Tom linje gir nytt avsnitt. Linjer som starter med - blir punktliste.",
    instruction: "Skriv ett steg per linje, så nummereres de.",
    program: "Start linjen med klokkeslett, f.eks. 12.00 Oppmøte.",
};

/** Fill in, and the page is laid out. Everything can be changed afterwards. */
export default function SetupScreen() {
    const insets = useSafeAreaInsets();
    const headerHeight = useHeaderHeight();
    const [presets, setPresets] = useState<PresetImage[]>([]);
    const [hasDraft, setHasDraft] = useState(false);
    const [creating, setCreating] = useState(false);
    const [input, setInput] = useState<PdfSetupInput>({
        templateId: pdfBuilderTemplates[0].id,
        title: "",
        ingress: "",
        description: "",
        footer: "",
        paletteId: pdfBuilderPalettes[0].id,
        imageUrl: null,
        imagePlacement: "top",
        imageSize: "large",
    });
    const change = (next: Partial<PdfSetupInput>) => setInput((current) => ({ ...current, ...next }));

    useEffect(() => {
        fetchPresetImages().then(setPresets).catch((error) => console.warn("[PdfBuilder] preset images:", error));
    }, []);
    useFocusEffect(useCallback(() => {
        loadDraft().then((draft) => setHasDraft(!!draft));
    }, []));

    const pickOwn = async () => {
        try {
            const ref = await pickImage("photo");
            if (ref) change({ imageUrl: ref });
        } catch (error: any) {
            console.warn("[PdfBuilder] picture:", error);
            Alert.alert("Kunne ikke åpne bildet", String(error?.message ?? "Prøv et annet bilde."));
        }
    };

    const create = async () => {
        setCreating(true);
        try {
            const draft = await loadDraft();
            await saveDraft(buildDocument(input, draft?.appearance ?? defaultAppearance));
            router.push("/pdf-builder/editor");
        } finally {
            setCreating(false);
        }
    };

    return (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={headerHeight}>
            <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
                <Text style={styles.lead}>Fyll inn, så setter vi opp siden. Du kan endre alt etterpå.</Text>
                {hasDraft ? <Button variant="soft" label="Fortsett på forrige utkast" onPress={() => router.push("/pdf-builder/editor")} /> : null}

                <Section title="Mal">
                    <View style={styles.templates}>
                        {pdfBuilderTemplates.filter((t) => t.id !== "blank").map((t) => {
                            const on = input.templateId === t.id;
                            return (
                                <Tappable key={t.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => change({ templateId: t.id, imageSize: t.id === "poster" ? "large" : "medium" })} style={[styles.template, on && styles.templateOn]}>
                                    <Text style={styles.templateName}>{t.name}</Text>
                                    <Text style={styles.templateText}>{t.description}</Text>
                                </Tappable>
                            );
                        })}
                    </View>
                </Section>

                <Field title="Tittel" value={input.title} onChangeText={(title) => change({ title })} />
                <Field title="Ingress" placeholder="F.eks. dato og sted" value={input.ingress} onChangeText={(ingress) => change({ ingress })} />
                <Field title="Beskrivelse" hint={HINTS[input.templateId]} value={input.description} onChangeText={(description) => change({ description })} multiline style={{ minHeight: 140 }} />
                <Field title="Bunntekst" placeholder="Valgfritt, f.eks. kontaktinfo" value={input.footer} onChangeText={(footer) => change({ footer })} multiline style={{ minHeight: 64 }} />

                <Section title="Bilde">
                    <PicturePicker
                        presets={presets}
                        value={input.imageUrl}
                        placement={input.imagePlacement}
                        size={input.imageSize}
                        onSelect={(imageUrl) => change({ imageUrl })}
                        onPickOwn={pickOwn}
                        onPlacement={(imagePlacement) => change({ imagePlacement })}
                        onSize={(imageSize) => change({ imageSize })}
                    />
                </Section>

                <Section title="Farge">
                    <ColorPicker value={input.paletteId} onChange={(paletteId) => change({ paletteId })} />
                </Section>

                <Button label="Lag siden" onPress={() => void create()} loading={creating} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <View style={{ gap: 8 }}>
            <Text style={styles.label}>{title}</Text>
            {children}
        </View>
    );
}

function Field({ title, hint, style, ...rest }: TextInputProps & { title: string; hint?: string }) {
    return (
        <Section title={title}>
            <TextInput {...rest} accessibilityLabel={title} placeholderTextColor={Palette.secondary} textAlignVertical={rest.multiline ? "top" : "center"} style={[styles.input, style]} />
            {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </Section>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: Palette.background },
    content: { padding: 20, gap: 22, width: "100%", maxWidth: 680, alignSelf: "center" },
    lead: { fontSize: 15, lineHeight: 21, color: Palette.secondary },
    label: { fontSize: 14, fontWeight: "600", color: Palette.secondary, marginLeft: 4 },
    input: { minHeight: 48, borderRadius: 14, borderCurve: "continuous", backgroundColor: Palette.surface, paddingHorizontal: 14, paddingVertical: 12, fontSize: 17, color: Palette.ink },
    hint: { fontSize: 13, lineHeight: 18, color: Palette.secondary, marginLeft: 4 },
    templates: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    template: { flexBasis: "47%", flexGrow: 1, gap: 3, padding: 12, borderRadius: 16, borderCurve: "continuous", backgroundColor: Palette.surface, borderWidth: 2, borderColor: "transparent" },
    templateOn: { borderColor: Palette.accent },
    templateName: { fontSize: 16, fontWeight: "700", color: Palette.ink },
    templateText: { fontSize: 13, lineHeight: 17, color: Palette.secondary },
});
