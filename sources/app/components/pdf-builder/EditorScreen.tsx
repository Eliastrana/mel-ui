import { useHeaderHeight } from "@react-navigation/elements";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import { Stack, router } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import DesignSheet from "@/components/pdf-builder/DesignSheet";
import Toolbar, { type Format } from "@/components/pdf-builder/Toolbar";
import Glyph from "@/components/ui/Glyph";
import { Button, Tappable } from "@/components/ui/kit";
import { Palette } from "@/constants/theme";
import { getPalette, pdfBuilderTemplates, type PdfBuilderAppearance, type PdfBuilderDocument, type PdfBuilderTemplate } from "@/lib/pdfBuilder/model";
import { pageHtml } from "@/lib/pdfBuilder/pageHtml";
import { fetchPresetImages, fontFaces, imageData, loadDraft, loadTemplates, saveDraft, saveTemplates, type PresetImage } from "@/lib/pdfBuilder/storage";

/** A4 in points. */
const PDF_SIZE = { width: 595, height: 842 };
/**
 * The page is laid out 794 px wide. iOS prints one px as 0.8 pt and Android as
 * 0.75 pt, so on iOS the finished page is scaled down to fill the sheet exactly.
 */
const PRINT_FIT = Platform.OS === "ios" ? PDF_SIZE.width / 0.8 / 794 : 1;

type PageMessage =
    | { type: "ready" }
    | { type: "text"; html: string; footerHtml: string }
    | { type: "appearance"; change: Partial<PdfBuilderAppearance> }
    | { type: "fit"; atLimit: boolean; overflowing: boolean }
    | { type: "focus"; field: "body" | "footer"; editing: boolean }
    | ({ type: "format" } & Format)
    | { type: "export"; html: string; title: string }
    | { type: "image"; data: string; title: string }
    | { type: "imageFailed" };

export default function EditorScreen() {
    const insets = useSafeAreaInsets();
    const headerHeight = useHeaderHeight();
    const web = useRef<WebView>(null);

    const [doc, setDoc] = useState<PdfBuilderDocument | null>(null);
    const [html, setHtml] = useState<string | null>(null);
    /** Counts page loads, so a reloaded page gets its content again. */
    const [ready, setReady] = useState(0);
    const [presets, setPresets] = useState<PresetImage[]>([]);
    const [templates, setTemplates] = useState<PdfBuilderTemplate[]>([]);
    const [design, setDesign] = useState(false);
    const [editing, setEditing] = useState(false);
    const [field, setField] = useState<"body" | "footer">("body");
    const [format, setFormat] = useState<Format>({ block: "", active: [], size: null });
    const [wholePage, setWholePage] = useState(false);
    const [atLimit, setAtLimit] = useState(false);
    const [overflowing, setOverflowing] = useState(false);
    const [sharing, setSharing] = useState(false);
    const [picturing, setPicturing] = useState(false);
    const destination = useRef<"/arrangementer/ny" | "/news/ny">("/arrangementer/ny");
    /** Counts up when the written text must be replaced, as when a template is applied. */
    const [textVersion, setTextVersion] = useState(0);

    const sentText = useRef(-1);
    const sentImages = useRef("");
    const sends = useRef(0);

    useEffect(() => {
        loadDraft().then((draft) => setDoc(draft ?? pdfBuilderTemplates[0].document));
        loadTemplates().then(setTemplates);
        fetchPresetImages().then(setPresets).catch(() => {});
        fontFaces()
            .catch((error) => { console.warn("[PdfBuilder] fonts:", error); return ""; })
            .then((fonts) => setHtml(pageHtml(fonts, Palette.background)));
    }, []);

    useEffect(() => {
        if (doc) saveDraft(doc).catch((error) => console.warn("[PdfBuilder] Could not save the draft:", error));
    }, [doc]);

    const inject = (script: string) => web.current?.injectJavaScript(`${script};true;`);

    // Sends the look of the page. The text is only sent when it is replaced, or the cursor would jump.
    const appearance = doc?.appearance;
    const baseSize = doc?.baseSize;
    const textScale = doc?.textScale;
    const latest = useRef(doc);
    useEffect(() => { latest.current = doc; }, [doc]);
    useEffect(() => {
        if (!ready || !latest.current || !appearance) return;
        const send = ++sends.current;
        const refs = `${appearance.backgroundImageUrl}|${appearance.logoImageUrl}`;
        (async () => {
            let images: { photo: string | null; logo: string | null } | undefined;
            if (refs !== sentImages.current) {
                const [photo, logo] = await Promise.all(
                    [appearance.backgroundImageUrl, appearance.logoImageUrl].map((ref) =>
                        imageData(ref).catch((error) => {
                            console.warn("[PdfBuilder] picture:", error);
                            Alert.alert("Kunne ikke hente bildet", "Sjekk nettforbindelsen og prøv igjen.");
                            return null;
                        }),
                    ),
                );
                images = { photo, logo };
            }
            // A newer change is on its way.
            if (send !== sends.current || !latest.current) return;
            sentImages.current = refs;
            const state = { doc: latest.current, palette: getPalette(appearance.paletteId), images };
            inject(`window.PDF.load(${JSON.stringify(state)},${textVersion !== sentText.current})`);
            sentText.current = textVersion;
        })();
    }, [ready, appearance, baseSize, textScale, textVersion]);

    const updateAppearance = useCallback((change: Partial<PdfBuilderAppearance>) => {
        setDoc((current) => (current ? { ...current, appearance: { ...current.appearance, ...change } } : current));
    }, []);

    const share = async (pdfHtml: string, title: string) => {
        try {
            const printed = await Print.printToFileAsync({ html: pdfHtml, ...PDF_SIZE, margins: { top: 0, left: 0, right: 0, bottom: 0 } });
            const name = title.replace(/[^\p{L}\p{N} _-]+/gu, "").trim() || "Meløya";
            const target = new File(Paths.cache, `${name}.pdf`);
            if (target.exists) target.delete();
            new File(printed.uri).move(target);
            await Sharing.shareAsync(target.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
        } catch (error: any) {
            Alert.alert("Kunne ikke lage PDF-en", String(error?.message ?? "Prøv igjen."));
        } finally {
            setSharing(false);
        }
    };

    const makePicture = (pathname: typeof destination.current) => {
        destination.current = pathname;
        setPicturing(true);
        inject("window.PDF.command('done');window.PDF.exportImage()");
    };

    const usePoster = () => {
        Alert.alert("Bruk denne plakaten", "Plakaten legges inn som bilde. Resten fyller du ut som vanlig.", [
            { text: "I et arrangement", onPress: () => makePicture("/arrangementer/ny") },
            { text: "I en nyhet", onPress: () => makePicture("/news/ny") },
            { text: "Avbryt", style: "cancel" },
        ]);
    };

    // Saves the picture to a file and opens the publisher with it filled in.
    const publish = (data: string, title: string) => {
        try {
            const file = new File(Paths.cache, `plakat-${Date.now()}.jpg`);
            file.create();
            file.write(data, { encoding: "base64" });
            router.push({ pathname: destination.current, params: { photo: file.uri, title } });
        } catch (error) {
            console.warn("[PdfBuilder] Could not save the picture:", error);
            Alert.alert("Kunne ikke lage bildet", "Prøv igjen.");
        } finally {
            setPicturing(false);
        }
    };

    const onMessage = (event: WebViewMessageEvent) => {
        const message = JSON.parse(event.nativeEvent.data) as PageMessage;
        switch (message.type) {
            case "ready":
                sentImages.current = "";
                sentText.current = -1;
                setReady((loads) => loads + 1);
                setEditing(false);
                setWholePage(false);
                break;
            case "text":
                setDoc((current) => (current ? { ...current, html: message.html, footerHtml: message.footerHtml } : current));
                break;
            case "appearance":
                updateAppearance(message.change);
                break;
            case "fit":
                setAtLimit(message.atLimit);
                setOverflowing(message.overflowing);
                break;
            case "focus":
                setEditing(message.editing);
                setField(message.field);
                if (!message.editing) setWholePage(false);
                break;
            case "format":
                setFormat(message);
                break;
            case "export":
                void share(message.html, message.title);
                break;
            case "image":
                publish(message.data, message.title);
                break;
            case "imageFailed":
                setPicturing(false);
                Alert.alert("Kunne ikke lage bildet", "Prøv igjen.");
                break;
        }
    };

    const applyTemplate = (template: PdfBuilderTemplate) => {
        setDoc((current) => ({
            ...template.document,
            // Built-in templates change the words, not the chosen look.
            appearance: template.isCustom || !current ? template.document.appearance : current.appearance,
        }));
        setTextVersion((version) => version + 1);
        setDesign(false);
    };

    const changeTemplates = (next: PdfBuilderTemplate[]) => {
        setTemplates(next);
        saveTemplates(next).catch(() => Alert.alert("Kunne ikke lagre malen"));
    };

    const source = useMemo(() => (html ? { html, baseUrl: "about:blank" } : null), [html]);

    return (
        <>
            <Stack.Screen
                options={{
                    headerRight: () => (
                        <Tappable
                            accessibilityRole="button"
                            accessibilityLabel="Del PDF"
                            disabled={ready === 0 || sharing}
                            onPress={() => { setSharing(true); inject(`window.PDF.command('done');window.PDF.exportPdf(${PRINT_FIT})`); }}
                            hitSlop={10}
                            style={styles.share}
                        >
                            {sharing ? <ActivityIndicator color={Palette.accent} /> : <Glyph sf="square.and.arrow.up" material="share" size={22} color={Palette.accent} />}
                        </Tappable>
                    ),
                }}
            />
            <KeyboardAvoidingView style={styles.screen} behavior="padding" keyboardVerticalOffset={headerHeight}>
                {overflowing ? <Text style={styles.warning}>Det er for mye tekst til én side.</Text> : null}
                <View style={{ flex: 1 }}>
                    {source && doc ? (
                        <WebView
                            ref={web}
                            source={source}
                            originWhitelist={["*"]}
                            onMessage={onMessage}
                            // The page never navigates anywhere.
                            onShouldStartLoadWithRequest={(request) => request.url.startsWith("about:")}
                            onContentProcessDidTerminate={() => web.current?.reload()}
                            keyboardDisplayRequiresUserAction={false}
                            hideKeyboardAccessoryView
                            scrollEnabled={false}
                            bounces={false}
                            style={styles.web}
                        />
                    ) : (
                        <ActivityIndicator style={{ marginTop: 40 }} color={Palette.accent} />
                    )}
                    {ready > 0 ? (
                        <Tappable
                            accessibilityRole="button"
                            accessibilityLabel="Sentrer arket"
                            onPress={() => inject("window.PDF.command('center')")}
                            style={styles.center}
                        >
                            <Glyph sf="scope" material="center-focus-strong" size={22} color={Palette.accent} />
                        </Tappable>
                    ) : null}
                </View>
                <Toolbar
                    editing={editing}
                    field={field}
                    format={format}
                    textScale={doc?.textScale ?? 1}
                    atLimit={atLimit}
                    wholePage={wholePage}
                    onCommand={(name, value) => inject(`window.PDF.command(${JSON.stringify(name)},${JSON.stringify(value ?? null)})`)}
                    onTextScale={(next) => setDoc((current) => (current ? { ...current, textScale: next } : current))}
                    onWholePage={() => { inject(`window.PDF.command('wholePage','${!wholePage}')`); setWholePage(!wholePage); }}
                    onDesign={() => setDesign(true)}
                />
                {!editing ? (
                    <View style={[styles.publish, { paddingBottom: Math.max(insets.bottom, 12) }]}>
                        <Button label="Bruk denne plakaten" onPress={usePoster} loading={picturing} disabled={ready === 0} />
                    </View>
                ) : null}
            </KeyboardAvoidingView>
            {doc ? (
                <DesignSheet
                    visible={design}
                    onClose={() => setDesign(false)}
                    appearance={doc.appearance}
                    onAppearance={updateAppearance}
                    presets={presets}
                    customTemplates={templates}
                    onApplyTemplate={applyTemplate}
                    onSaveTemplate={(name) => changeTemplates([{ id: `custom-${Date.now()}`, name, description: "Egen mal", document: doc, isCustom: true }, ...templates])}
                    onDeleteTemplate={(id) => changeTemplates(templates.filter((t) => t.id !== id))}
                />
            ) : null}
        </>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: Palette.background },
    web: { flex: 1, backgroundColor: Palette.background },
    share: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
    publish: { backgroundColor: Palette.surface, paddingHorizontal: 16 },
    center: { position: "absolute", right: 12, bottom: 12, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: Palette.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: Palette.border },
    warning: { textAlign: "center", fontSize: 13, fontWeight: "600", color: "#B3261E", paddingVertical: 6, paddingHorizontal: 16 },
});
