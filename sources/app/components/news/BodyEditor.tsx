import React, { useRef, useState } from "react";
import dayjs from "@/utils/dayjsConfig";
import { fetchAllUpcoming } from "@/lib/upcomingEvents";
import { Alert, StyleSheet, Text, TextInput, View, type NativeSyntheticEvent, type TextInputSelectionChangeEventData } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { Chip, Tappable } from "@/components/ui/kit";
import { emptyText, newKey, type EBlock, type ListKind, type TextStyle } from "@/lib/newsBody";

type Sel = { start: number; end: number };

const STYLE_CHIPS: { id: string; label: string; style: TextStyle; list?: ListKind }[] = [
    { id: "normal", label: "Tekst", style: "normal" },
    { id: "h1", label: "Overskrift", style: "h1" },
    { id: "h2", label: "Mellomtittel", style: "h2" },
    { id: "h3", label: "Liten tittel", style: "h3" },
    { id: "blockquote", label: "Sitat", style: "blockquote" },
    { id: "bullet", label: "Punktliste", style: "normal", list: "bullet" },
    { id: "number", label: "Nummerert", style: "normal", list: "number" },
];

const TEXT_STYLE: Record<TextStyle, object> = {
    normal: { fontSize: 17, lineHeight: 25 },
    h1: { fontSize: 28, lineHeight: 33, fontWeight: "800" },
    h2: { fontSize: 23, lineHeight: 28, fontWeight: "700" },
    h3: { fontSize: 19, lineHeight: 24, fontWeight: "700" },
    blockquote: { fontSize: 18, lineHeight: 26, fontStyle: "italic" },
};

/** The article body: a list of blocks (text, photo, poll, video, video gallery, embed) with a small formatting toolbar. */
export default function BodyEditor({ value, onChange }: { value: EBlock[]; onChange: (v: EBlock[]) => void }) {
    const [focus, setFocus] = useState<string | null>(null);
    const [linkOpen, setLinkOpen] = useState(false);
    const [eventsOpen, setEventsOpen] = useState(false);
    const [events, setEvents] = useState<{ id: string; title: string; at: Date }[] | null>(null);
    // Upcoming events, one row per event (a repeating one shows its next date).
    const openEvents = () => {
        setEventsOpen((o) => !o);
        if (events) return;
        fetchAllUpcoming(60)
            .then((list) => {
                const seen = new Map<string, { id: string; title: string; at: Date }>();
                for (const e of list) {
                    const id = String(e._id).replace(/^drafts\./, "");
                    if (!seen.has(id)) seen.set(id, { id, title: e.title, at: e.occurrenceDate });
                }
                setEvents([...seen.values()].slice(0, 20));
            })
            .catch(() => setEvents([]));
    };
    const [linkUrl, setLinkUrl] = useState("https://");
    const sel = useRef<Record<string, Sel>>({});
    const [forced, setForced] = useState<{ key: string; sel: Sel } | null>(null);

    const patch = (key: string, p: Partial<EBlock>) => onChange(value.map((b) => (b.key === key ? ({ ...b, ...p } as EBlock) : b)));
    /** Return starts a new block, so a heading, quote or list item only ever covers its own paragraph. */
    const [fresh, setFresh] = useState<string | null>(null);
    const editText = (b: Extract<EBlock, { type: "text" }>, text: string) => {
        if (!text.includes("\n")) { patch(b.key, { text } as Partial<EBlock>); return; }
        const parts = text.split("\n");
        const next: EBlock[] = parts.slice(1).map((t) => ({ key: newKey(), type: "text", style: b.style === "normal" || b.list ? b.style : "normal", list: b.list, text: t }));
        const i = value.findIndex((x) => x.key === b.key);
        onChange([...value.slice(0, i), { ...b, text: parts[0] }, ...next, ...value.slice(i + 1)]);
        const last = next[next.length - 1];
        setFresh(last.key);
        setFocus(last.key);
    };
    const remove = (key: string) => onChange(value.length > 1 ? value.filter((b) => b.key !== key) : [emptyText()]);
    const move = (key: string, dir: -1 | 1) => {
        const i = value.findIndex((b) => b.key === key);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= value.length) return;
        const next = [...value];
        [next[i], next[j]] = [next[j], next[i]];
        onChange(next);
    };
    /** New blocks go right after the block you are in (splitting the text at the cursor), so they stay in reading order. */
    const insert = (blocks: EBlock[]) => {
        const i = value.findIndex((x) => x.key === focus);
        if (i < 0) { onChange([...value, ...blocks]); setFocus(blocks[blocks.length - 1].key); return; }
        const cur = value[i];
        let before = value.slice(0, i + 1);
        let after = value.slice(i + 1);
        if (cur.type === "text") {
            const s = sel.current[cur.key];
            const at = s ? s.start : cur.text.length;
            const tail = cur.text.slice(at);
            if (tail.trim() && at > 0) {
                before = [...value.slice(0, i), { ...cur, text: cur.text.slice(0, at) }];
                after = [{ key: newKey(), type: "text", style: "normal", text: tail }, ...value.slice(i + 1)];
            }
        }
        onChange([...before, ...blocks, ...after]);
        const last = blocks[blocks.length - 1];
        setFocus(last.key);
        if (last.type === "text") setFresh(last.key);
    };
    const add = (b: EBlock) => insert([b]);

    /** Wraps the selected text of the focused block in `open`…`close` (or drops a pair at the cursor). */
    const wrap = (open: string, close = open, fallback = "") => {
        const b = value.find((x) => x.key === focus);
        if (!b || b.type !== "text") return;
        const s = sel.current[b.key] ?? { start: b.text.length, end: b.text.length };
        const chosen = b.text.slice(s.start, s.end) || fallback;
        const text = b.text.slice(0, s.start) + open + chosen + close + b.text.slice(s.end);
        patch(b.key, { text } as Partial<EBlock>);
        const at = s.start + open.length;
        setForced({ key: b.key, sel: { start: at, end: at + chosen.length } });
    };

    const insertLink = () => {
        const url = linkUrl.trim();
        if (!/^https?:\/\/\S+$/i.test(url)) return;
        wrap("[", `](${url})`, "lenketekst");
        setLinkOpen(false);
        setLinkUrl("https://");
    };

    const addPhoto = async () => {
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, allowsMultipleSelection: true, selectionLimit: 10 });
        if (res.canceled) return;
        insert(res.assets.map((a): EBlock => ({ key: newKey(), type: "image", uri: a.uri, caption: "" })));
    };
    const swapPhoto = async (key: string) => {
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
        if (!res.canceled && res.assets[0]) patch(key, { uri: res.assets[0].uri, imagePath: undefined, assetRef: undefined } as Partial<EBlock>);
    };

    const pickVideoFile = async () => {
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["videos"], quality: 1 });
        const a = res.assets?.[0];
        if (res.canceled || !a) return null;
        const mb = (a.fileSize ?? 0) / 1048576;
        if (mb > 100) { Alert.alert("For stor video", "Videoen kan være opptil 100 MB. Lim inn en YouTube-lenke for lengre videoer."); return null; }
        return { uri: a.uri, sizeMB: Math.round(mb * 10) / 10 };
    };
    const pickVideo = async (key: string) => {
        const v = await pickVideoFile();
        if (v) patch(key, { ...v, videoPath: undefined, file: undefined } as Partial<EBlock>);
    };
    const pickGalleryVideo = async (b: Extract<EBlock, { type: "gallery" }>, k: number) => {
        const v = await pickVideoFile();
        if (v) patch(b.key, { items: b.items.map((x, n) => (n === k ? { ...x, ...v, videoPath: undefined, file: undefined } : x)) } as Partial<EBlock>);
    };

    const focusedText = value.find((b) => b.key === focus && b.type === "text");

    const formatBar = (
        <View style={styles.toolbar}>
                    <View style={styles.toolRow}>
                        <Tool label="B" bold onPress={() => wrap("**", "**", "fet")} />
                        <Tool label="I" italic onPress={() => wrap("*", "*", "kursiv")} />
                        <Tool label="U" underline onPress={() => wrap("__", "__", "understreket")} />
                        <Tappable accessibilityRole="button" accessibilityLabel="Lenke" onPress={() => setLinkOpen((o) => !o)} style={[styles.tool, linkOpen && styles.toolOn]}>
                            <Glyph sf="link" material="link" size={17} color={linkOpen ? Palette.onAccent : Palette.accent} weight="semibold" />
                        </Tappable>
                    </View>
                    {linkOpen ? (
                        <View style={styles.optRow}>
                            <TextInput style={[styles.field, { flex: 1 }]} autoFocus autoCapitalize="none" autoCorrect={false} keyboardType="url" value={linkUrl} onChangeText={setLinkUrl} placeholder="https://" placeholderTextColor={Palette.secondary} onSubmitEditing={insertLink} />
                            <Chip label="Sett inn" selected onPress={insertLink} />
                        </View>
                    ) : null}
                </View>
    );

    const controls = (
        <View style={{ gap: 12 }}>
            <View style={styles.addRow}>
                <Chip label="+ Tekst" onPress={() => add(emptyText())} />
                <Chip label="+ Bilde" onPress={addPhoto} />
                <Chip label="+ Avstemning" onPress={() => add({ key: newKey(), type: "poll", question: "", options: ["", ""] })} />
                <Chip label="+ Video" onPress={() => add({ key: newKey(), type: "video", url: "", caption: "" })} />
                <Chip label="+ Videogalleri" onPress={() => add({ key: newKey(), type: "gallery", title: "", items: [{ url: "", caption: "" }] })} />
                <Chip label="+ Innbygging" onPress={() => add({ key: newKey(), type: "embed", code: "", title: "" })} />
                <Chip label="+ Arrangement" selected={eventsOpen} onPress={openEvents} />
            </View>
            {eventsOpen ? (
                <View style={styles.eventPicker}>
                    {events === null ? <Text style={styles.note}>Henter arrangementer …</Text> : events.length === 0 ? <Text style={styles.note}>Ingen kommende arrangementer.</Text> : events.map((e, i) => (
                        <Tappable key={e.id} accessibilityRole="button" accessibilityLabel={`Legg til ${e.title}`} onPress={() => { add({ key: newKey(), type: "event", eventId: e.id, title: e.title }); setEventsOpen(false); }} style={[styles.eventRow, i > 0 && styles.eventRowBorder]}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.eventTitle} numberOfLines={1}>{e.title}</Text>
                                <Text style={styles.note}>{dayjs(e.at).tz("Europe/Oslo").format("dddd D. MMMM [kl.] HH:mm")}</Text>
                            </View>
                            <Glyph sf="plus" material="add" size={15} color={Palette.accent} weight="semibold" />
                        </Tappable>
                    ))}
                </View>
            ) : null}
        </View>
    );

    return (
        <View style={{ gap: 12 }}>
            {value.map((b, i) => (
                <React.Fragment key={b.key}>
                <View onTouchStart={() => setFocus(b.key)} style={[styles.block, focus === b.key && styles.blockFocus]}>
                    <View style={styles.blockHead}>
                        <Text style={styles.blockLabel}>{LABEL[b.type]}</Text>
                        <View style={{ flex: 1 }} />
                        <Tappable accessibilityLabel="Flytt opp" disabled={i === 0} hitSlop={8} onPress={() => move(b.key, -1)} style={[styles.icon, i === 0 && { opacity: 0.25 }]}><Glyph sf="chevron.up" material="expand-less" size={15} color={Palette.secondary} weight="semibold" /></Tappable>
                        <Tappable accessibilityLabel="Flytt ned" disabled={i === value.length - 1} hitSlop={8} onPress={() => move(b.key, 1)} style={[styles.icon, i === value.length - 1 && { opacity: 0.25 }]}><Glyph sf="chevron.down" material="expand-more" size={15} color={Palette.secondary} weight="semibold" /></Tappable>
                        <Tappable accessibilityLabel="Fjern blokken" hitSlop={8} onPress={() => remove(b.key)} style={styles.icon}><Glyph sf="trash" material="delete" size={15} color={Palette.secondary} /></Tappable>
                    </View>

                    {b.type === "text" ? (
                        <>
                            {focus === b.key ? (
                                <View style={styles.chipRow}>
                                    {STYLE_CHIPS.map((c) => <Chip key={c.id} label={c.label} selected={b.style === c.style && b.list === c.list} onPress={() => patch(b.key, { style: c.style, list: c.list } as Partial<EBlock>)} />)}
                                </View>
                            ) : null}
                            {focus === b.key ? formatBar : null}
                            <View style={styles.textRow}>
                                {b.list ? <Text style={styles.listMark}>{b.list === "bullet" ? "•" : `${value.slice(0, i + 1).filter((x) => x.type === "text" && x.list === "number").length}.`}</Text> : null}
                                <TextInput
                                    style={[styles.text, TEXT_STYLE[b.style], b.style === "blockquote" && styles.quote, { flex: 1 }]}
                                    multiline
                                    scrollEnabled={false}
                                    placeholder={b.style === "normal" ? "Skriv her …" : "Tekst"}
                                    placeholderTextColor={Palette.secondary}
                                    value={b.text}
                                    onChangeText={(text) => editText(b, text)}
                                    autoFocus={fresh === b.key}
                                    onFocus={() => setFocus(b.key)}
                                    onSelectionChange={(e: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => { sel.current[b.key] = e.nativeEvent.selection; if (forced?.key === b.key) setForced(null); }}
                                    selection={forced?.key === b.key ? forced.sel : undefined}
                                    maxLength={20000}
                                />
                            </View>
                        </>
                    ) : b.type === "image" ? (
                        <View style={{ gap: 8 }}>
                            <Tappable accessibilityRole="button" accessibilityLabel="Bytt bilde" onPress={() => swapPhoto(b.key)} style={styles.photo}>
                                {b.uri ? <Image source={{ uri: b.uri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Glyph sf="photo" material="photo" size={26} color={Palette.accent} />}
                            </Tappable>
                            <TextInput style={styles.field} placeholder="Bildetekst (valgfritt)" placeholderTextColor={Palette.secondary} value={b.caption} onChangeText={(caption) => patch(b.key, { caption } as Partial<EBlock>)} maxLength={300} />
                        </View>
                    ) : b.type === "poll" ? (
                        <View style={{ gap: 8 }}>
                            <TextInput style={styles.field} placeholder="Spørsmål" placeholderTextColor={Palette.secondary} value={b.question} onChangeText={(question) => patch(b.key, { question } as Partial<EBlock>)} maxLength={200} />
                            {b.options.map((o, k) => (
                                <View key={k} style={styles.optRow}>
                                    <TextInput style={[styles.field, { flex: 1 }]} placeholder={`Alternativ ${k + 1}`} placeholderTextColor={Palette.secondary} value={o} onChangeText={(t) => patch(b.key, { options: b.options.map((x, n) => (n === k ? t : x)) } as Partial<EBlock>)} maxLength={120} />
                                    {b.options.length > 2 ? <Tappable accessibilityLabel="Fjern alternativet" hitSlop={8} onPress={() => patch(b.key, { options: b.options.filter((_, n) => n !== k) } as Partial<EBlock>)} style={styles.icon}><Glyph sf="xmark" material="close" size={14} color={Palette.secondary} /></Tappable> : null}
                                </View>
                            ))}
                            {b.options.length < 10 ? <Chip label="Legg til alternativ" onPress={() => patch(b.key, { options: [...b.options, ""] } as Partial<EBlock>)} /> : null}
                        </View>
                    ) : b.type === "video" ? (
                        <View style={{ gap: 8 }}>
                            {b.uri || b.videoPath || b.file ? (
                                <View style={styles.videoRow}>
                                    <View style={styles.videoIcon}><Glyph sf="play.fill" material="play-arrow" size={18} color={Palette.accent} /></View>
                                    <Text style={[styles.note, { flex: 1, color: Palette.ink }]}>{b.uri ? `Video fra telefonen${b.sizeMB ? ` · ${b.sizeMB} MB` : ""}` : "Opplastet video beholdes"}</Text>
                                    {b.uri ? <Chip label="Bytt" onPress={() => pickVideo(b.key)} /> : null}
                                    <Tappable accessibilityLabel="Fjern videofilen" hitSlop={8} onPress={() => patch(b.key, { uri: undefined, videoPath: undefined, file: undefined, sizeMB: undefined } as Partial<EBlock>)} style={styles.icon}><Glyph sf="xmark" material="close" size={14} color={Palette.secondary} /></Tappable>
                                </View>
                            ) : (
                                <Chip label="Velg video fra telefonen" onPress={() => pickVideo(b.key)} />
                            )}
                            {b.uri || b.videoPath || b.file ? null : <Text style={styles.note}>eller lim inn lenke:</Text>}
                            {b.uri || b.videoPath || b.file ? null : <TextInput style={styles.field} placeholder="Lenke til YouTube / Vimeo" placeholderTextColor={Palette.secondary} autoCapitalize="none" autoCorrect={false} keyboardType="url" value={b.url} onChangeText={(url) => patch(b.key, { url } as Partial<EBlock>)} maxLength={1000} />}
                            <TextInput style={styles.field} placeholder="Tekst under videoen (valgfritt)" placeholderTextColor={Palette.secondary} value={b.caption} onChangeText={(caption) => patch(b.key, { caption } as Partial<EBlock>)} maxLength={300} />
                        </View>
                    ) : b.type === "gallery" ? (
                        <View style={{ gap: 8 }}>
                            <TextInput style={styles.field} placeholder="Tittel på galleriet (valgfritt)" placeholderTextColor={Palette.secondary} value={b.title} onChangeText={(title) => patch(b.key, { title } as Partial<EBlock>)} maxLength={150} />
                            {b.items.map((it, k) => (
                                <View key={k} style={styles.galleryItem}>
                                    <View style={{ flex: 1, gap: 6 }}>
                                        {it.uri || it.videoPath || it.file ? (
                                            <View style={styles.videoRow}>
                                                <View style={styles.videoIcon}><Glyph sf="play.fill" material="play-arrow" size={18} color={Palette.accent} /></View>
                                                <Text style={[styles.note, { flex: 1, color: Palette.ink }]}>{it.uri ? `Video fra telefonen${it.sizeMB ? ` · ${it.sizeMB} MB` : ""}` : "Opplastet video beholdes"}</Text>
                                                <Tappable accessibilityLabel="Fjern videofilen" hitSlop={8} onPress={() => patch(b.key, { items: b.items.map((x, n) => (n === k ? { ...x, uri: undefined, videoPath: undefined, file: undefined, sizeMB: undefined } : x)) } as Partial<EBlock>)} style={styles.icon}><Glyph sf="xmark" material="close" size={14} color={Palette.secondary} /></Tappable>
                                            </View>
                                        ) : (
                                            <>
                                                <Chip label="Velg video fra telefonen" onPress={() => pickGalleryVideo(b, k)} />
                                                <TextInput style={styles.field} placeholder="eller lenke til video" placeholderTextColor={Palette.secondary} autoCapitalize="none" autoCorrect={false} keyboardType="url" value={it.url} onChangeText={(url) => patch(b.key, { items: b.items.map((x, n) => (n === k ? { ...x, url } : x)) } as Partial<EBlock>)} maxLength={1000} />
                                            </>
                                        )}
                                        <TextInput style={styles.field} placeholder="Tekst (valgfritt)" placeholderTextColor={Palette.secondary} value={it.caption} onChangeText={(caption) => patch(b.key, { items: b.items.map((x, n) => (n === k ? { ...x, caption } : x)) } as Partial<EBlock>)} maxLength={300} />
                                    </View>
                                    {b.items.length > 1 ? <Tappable accessibilityLabel="Fjern videoen" hitSlop={8} onPress={() => patch(b.key, { items: b.items.filter((_, n) => n !== k) } as Partial<EBlock>)} style={styles.icon}><Glyph sf="xmark" material="close" size={14} color={Palette.secondary} /></Tappable> : null}
                                </View>
                            ))}
                            {b.items.length < 20 ? <Chip label="Legg til en video til" onPress={() => patch(b.key, { items: [...b.items, { url: "", caption: "" }] } as Partial<EBlock>)} /> : null}
                        </View>
                    ) : b.type === "event" ? (
                        <Text style={styles.note}>{b.title ? `${b.title} · ` : ""}Arrangementet vises som et kort i nyheten, og åpner arrangementet.</Text>
                    ) : (
                        <View style={{ gap: 8 }}>
                            <TextInput style={[styles.field, { minHeight: 90, textAlignVertical: "top", fontFamily: "Menlo" }]} multiline placeholder={'<iframe src="https://…"></iframe>'} placeholderTextColor={Palette.secondary} autoCapitalize="none" autoCorrect={false} value={b.code} onChangeText={(code) => patch(b.key, { code } as Partial<EBlock>)} maxLength={4000} />
                            <TextInput style={styles.field} placeholder="Tittel (for tilgjengelighet)" placeholderTextColor={Palette.secondary} value={b.title} onChangeText={(title) => patch(b.key, { title } as Partial<EBlock>)} maxLength={150} />
                            <Text style={styles.note}>Bare iframe-kode med https-adresse godtas.</Text>
                        </View>
                    )}
                </View>
                {focus === b.key ? controls : null}
                </React.Fragment>
            ))}
            {value.some((x) => x.key === focus) ? null : controls}

        </View>
    );
}

const LABEL: Record<EBlock["type"], string> = { text: "Tekst", image: "Bilde", poll: "Avstemning", video: "Video", gallery: "Videogalleri", embed: "Innbygging", event: "Arrangement" };

function Tool({ label, bold, italic, underline, onPress }: { label: string; bold?: boolean; italic?: boolean; underline?: boolean; onPress: () => void }) {
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={label === "B" ? "Fet" : label === "I" ? "Kursiv" : "Understreket"} onPress={onPress} style={styles.tool}>
            <Text style={{ fontSize: 17, color: Palette.accent, fontWeight: bold ? "800" : "500", fontStyle: italic ? "italic" : "normal", textDecorationLine: underline ? "underline" : "none" }}>{label}</Text>
        </Tappable>
    );
}

const styles = StyleSheet.create({
    block: { backgroundColor: Palette.surface, borderRadius: 20, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, gap: 8, borderWidth: 1.5, borderColor: "transparent" },
    blockFocus: { borderColor: Palette.accentSoft },
    blockHead: { flexDirection: "row", alignItems: "center", gap: 4 },
    blockLabel: { fontSize: 12, fontWeight: "700", color: Palette.secondary },
    icon: { width: 30, height: 30, alignItems: "center", justifyContent: "center" },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    textRow: { flexDirection: "row", gap: 8 },
    listMark: { fontSize: 17, lineHeight: 25, color: Palette.ink, minWidth: 18, paddingTop: 8 },
    text: { color: Palette.ink, paddingVertical: 8, minHeight: 44 },
    quote: { borderLeftWidth: 3, borderLeftColor: Palette.accent, paddingLeft: 12 },
    field: { fontSize: 16, color: Palette.ink, backgroundColor: Palette.background, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
    photo: { height: 180, borderRadius: 14, overflow: "hidden", backgroundColor: Palette.background, alignItems: "center", justifyContent: "center" },
    optRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    galleryItem: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
    videoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    videoIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: Palette.accentSoft, alignItems: "center", justifyContent: "center" },
    note: { fontSize: 13, color: Palette.secondary },
    toolbar: { gap: 8 },
    toolRow: { flexDirection: "row", gap: 8 },
    tool: { width: 44, height: 40, borderRadius: 12, backgroundColor: Palette.accentSoft, alignItems: "center", justifyContent: "center" },
    toolOn: { backgroundColor: Palette.accent },
    eventPicker: { backgroundColor: Palette.surface, borderRadius: 16, paddingHorizontal: 12 },
    eventRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11 },
    eventRowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border },
    eventTitle: { fontSize: 16, fontWeight: "600", color: Palette.ink },
    addRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
