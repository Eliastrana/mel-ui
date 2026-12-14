import { Palette } from "@/constants/theme";
// components/comments/Comments.tsx
import React, { useEffect, useState } from "react";
import {
    ActionSheetIOS,
    ActivityIndicator,
    Alert,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { Avatar } from "@/components/carpool/carpoolShared";
import Glyph from "@/components/ui/Glyph";
import { Button, Tappable, cardShadow } from "@/components/ui/kit";

import { useAuth } from "@/components/auth/AuthProvider";
import { addComment, deleteComment, subscribeComments, type CommentDoc } from "@/lib/comments";
import { reportComment, type ReportCategory } from "@/lib/commentReports";

function timeAgo(d?: Date) {
    if (!d) return "";
    const diff = Date.now() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "nå";
    if (mins < 60) return `${mins} min siden`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} t siden`;
    const days = Math.floor(hrs / 24);
    return `${days} d siden`;
}

const REPORT_CATEGORIES: Array<{ id: ReportCategory; label: string }> = [
    { id: "spam", label: "Spam" },
    { id: "harassment", label: "Trakassering" },
    { id: "hate", label: "Hat/hets" },
    { id: "nudity", label: "Nakenhet" },
    { id: "violence", label: "Vold/trusler" },
    { id: "misinformation", label: "Feilinformasjon" },
    { id: "other", label: "Annet" },
];

export default function Comments({ occurrenceId }: { occurrenceId: string }) {
    const { user, signInWithGoogle } = useAuth();

    const [items, setItems] = useState<CommentDoc[]>([]);
    const [text, setText] = useState("");
    const [posting, setPosting] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    // report modal state
    const [reportOpen, setReportOpen] = useState(false);
    const [reportTarget, setReportTarget] = useState<{
        commentId: string;
        ownerUid: string;
        ownerName: string;
        commentText: string;
    } | null>(null);
    const [reportCategory, setReportCategory] = useState<ReportCategory>("spam");
    const [reportMsg, setReportMsg] = useState("");
    const [reportSending, setReportSending] = useState(false);

    useEffect(() => {
        setLoading(true);
        const unsub = subscribeComments(occurrenceId, (rows) => {
            setItems(rows);
            setLoading(false);
        });
        return () => unsub?.();
    }, [occurrenceId]);

    // refresh relative time
    const [, setTick] = useState(0);
    useEffect(() => {
        const id = setInterval(() => setTick((t) => t + 1), 60_000);
        return () => clearInterval(id);
    }, []);

    const viewerName = user?.displayName ?? "Ukjent";

    async function submit() {
        if (!user) return;
        const clean = text.trim();
        if (!clean) return;

        setPosting(true);
        try {
            await addComment(occurrenceId, {
                text: clean,
                userId: user.uid,
                displayName: user.displayName ?? "Ukjent",
                photoURL: user.photoURL ?? null,
            });
            setText("");
        } catch (e) {
            console.warn(e);
            Alert.alert("Feil", "Kunne ikke poste kommentaren.");
        } finally {
            setPosting(false);
        }
    }

    async function onDelete(commentId: string, ownerUid: string) {
        if (!user || user.uid !== ownerUid) return;

        Alert.alert("Slett kommentar?", "Dette kan ikke angres.", [
            { text: "Avbryt", style: "cancel" },
            {
                text: "Slett",
                style: "destructive",
                onPress: async () => {
                    setDeletingId(commentId);
                    try {
                        setItems((prev) => prev.filter((x) => x.id !== commentId));
                        await deleteComment(occurrenceId, user.uid, commentId);
                    } catch (e) {
                        console.warn(e);
                        Alert.alert("Feil", "Kunne ikke slette kommentaren.");
                    } finally {
                        setDeletingId(null);
                    }
                },
            },
        ]);
    }

    async function openReport(c: CommentDoc) {
        if (!user) {
            await signInWithGoogle();
            return;
        }
        if (user.uid === c.userId) {
            Alert.alert("Info", "Du kan ikke rapportere din egen kommentar.");
            return;
        }

        setReportTarget({
            commentId: c.id,
            ownerUid: c.userId,
            ownerName: c.displayName ?? "Ukjent",
            commentText: c.text ?? "",
        });
        setReportCategory("spam");
        setReportMsg("");
        setReportOpen(true);
    }

    async function submitReport() {
        if (!user || !reportTarget) return;

        const cleanMsg = reportMsg.trim();
        if (cleanMsg.length < 5) {
            Alert.alert("Mangler tekst", "Skriv en kort forklaring (minst 5 tegn).");
            return;
        }

        setReportSending(true);
        try {
            await reportComment({
                occurrenceId,
                commentId: reportTarget.commentId,
                commentText: reportTarget.commentText,

                reportedUserId: reportTarget.ownerUid,
                reportedDisplayName: reportTarget.ownerName,

                reporterUserId: user.uid,
                reporterDisplayName: user.displayName ?? null,

                category: reportCategory,
                message: cleanMsg,
            });

            setReportOpen(false);
            setReportTarget(null);
            Alert.alert("Takk!", "Rapporten er sendt.");
        } catch (e: any) {
            console.warn("REPORT ERROR", e);
            Alert.alert("Feil", e?.message ?? "Kunne ikke sende rapporten.");
        } finally {
            setReportSending(false);
        }
    }

    function openMenu(c: CommentDoc) {
        const mine = user?.uid === c.userId;
        const options = mine ? ["Slett kommentar", "Avbryt"] : ["Rapporter", "Avbryt"];
        const run = (i: number) => {
            if (i !== 0) return;
            if (mine) void onDelete(c.id, c.userId);
            else void openReport(c);
        };
        if (Platform.OS === "ios") {
            ActionSheetIOS.showActionSheetWithOptions({ options, cancelButtonIndex: 1, destructiveButtonIndex: mine ? 0 : undefined }, run);
        } else {
            Alert.alert("Kommentar", undefined, [{ text: options[0], style: mine ? "destructive" : "default", onPress: () => run(0) }, { text: "Avbryt", style: "cancel" }]);
        }
    }

    const canSend = !posting && !!text.trim();

    return (
        <View style={styles.wrap}>
            <View style={styles.headRow}>
                <Text style={styles.h2} accessibilityRole="header">Kommentarer</Text>
                {items.length > 0 ? <View style={styles.countPill}><Text style={styles.countText}>{items.length}</Text></View> : null}
            </View>

            {user ? (
                <View style={[styles.composer, cardShadow]}>
                    <Avatar name={viewerName} photo={user.photoURL} size={36} />
                    <TextInput
                        value={text}
                        onChangeText={setText}
                        placeholder="Skriv en kommentar…"
                        placeholderTextColor={Palette.secondary}
                        multiline
                        style={styles.input}
                    />
                    <Tappable
                        accessibilityRole="button"
                        accessibilityLabel="Send kommentar"
                        disabled={!canSend}
                        onPress={submit}
                        style={[styles.sendBtn, !canSend && { opacity: 0.35 }]}
                    >
                        {posting ? <ActivityIndicator color="#fff" /> : <Glyph sf="arrow.up" material="arrow-upward" size={18} color="#fff" />}
                    </Tappable>
                </View>
            ) : (
                <Button label="Logg inn for å kommentere" onPress={signInWithGoogle} />
            )}

            {loading ? (
                <ActivityIndicator color={Palette.accent} style={{ paddingVertical: 16 }} />
            ) : items.length === 0 ? (
                <View style={styles.empty}>
                    <Glyph sf="bubble.left.and.bubble.right" material="forum" size={26} color={Palette.secondary} />
                    <Text style={styles.emptyText}>Ingen kommentarer ennå. Start samtalen!</Text>
                </View>
            ) : (
                <View style={[styles.list, cardShadow]}>
                    {items.map((c, i) => (
                        <View key={c.id} style={[styles.commentRow, i > 0 && styles.rowBorder]}>
                            <Avatar name={c.displayName ?? "Ukjent"} photo={c.photoURL} size={36} />
                            <View style={{ flex: 1 }}>
                                <View style={styles.commentTop}>
                                    <Text style={styles.name} numberOfLines={1}>{c.displayName}</Text>
                                    <Text style={styles.time}>{timeAgo(c.createdAt)}</Text>
                                </View>
                                <Text style={styles.body}>{c.text}</Text>
                            </View>
                            <Tappable accessibilityRole="button" accessibilityLabel="Flere valg" hitSlop={10} onPress={() => openMenu(c)} style={styles.more} disabled={deletingId === c.id}>
                                <Glyph sf="ellipsis" material="more-horiz" size={18} color={Palette.secondary} />
                            </Tappable>
                        </View>
                    ))}
                </View>
            )}

            {/* REPORT MODAL */}
            <Modal visible={reportOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setReportOpen(false)}>
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Rapporter kommentar</Text>
                            <Pressable onPress={() => setReportOpen(false)}>
                                <Text style={styles.modalClose}>Lukk</Text>
                            </Pressable>
                        </View>

                        <View style={{ padding: 12, gap: 10 }}>
                            <Text style={{ opacity: 0.7 }}>Velg kategori og forklar kort hva som er galt.</Text>

                            <View style={styles.catRow}>
                                {REPORT_CATEGORIES.map((c) => {
                                    const active = reportCategory === c.id;
                                    return (
                                        <Pressable
                                            key={c.id}
                                            onPress={() => setReportCategory(c.id)}
                                            style={[styles.catChip, active && styles.catChipActive]}
                                        >
                                            <Text style={[styles.catText, active && { color: "#fff" }]}>{c.label}</Text>
                                        </Pressable>
                                    );
                                })}
                            </View>

                            <TextInput
                                value={reportMsg}
                                onChangeText={setReportMsg}
                                placeholder="Forklaring…"
                                multiline
                                style={styles.reportInput}
                            />

                            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10 }}>
                                <Pressable onPress={() => setReportOpen(false)} style={styles.modalBtnGhost}>
                                    <Text style={styles.modalBtnGhostText}>Avbryt</Text>
                                </Pressable>

                                <Pressable
                                    onPress={submitReport}
                                    disabled={reportSending || reportMsg.trim().length < 5}
                                    style={[
                                        styles.modalBtnPrimary,
                                        (reportSending || reportMsg.trim().length < 5) && { opacity: 0.6 },
                                    ]}
                                >
                                    <Text style={styles.modalBtnPrimaryText}>
                                        {reportSending ? "Sender…" : "Send rapport"}
                                    </Text>
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { marginTop: 22, gap: 14 },
    headRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    h2: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5, color: Palette.ink },
    countPill: { minWidth: 26, height: 26, paddingHorizontal: 8, borderRadius: 13, backgroundColor: Palette.accentSoft, alignItems: "center", justifyContent: "center" },
    countText: { fontSize: 13, fontWeight: "700", color: Palette.accent },

    composer: { flexDirection: "row", alignItems: "flex-end", gap: 10, padding: 10, borderRadius: 26, borderCurve: "continuous", backgroundColor: Palette.surface },
    input: { flex: 1, maxHeight: 120, minHeight: 36, paddingTop: 8, paddingBottom: 8, fontSize: 16, color: Palette.ink },
    sendBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },

    empty: { alignItems: "center", gap: 8, paddingVertical: 20 },
    emptyText: { fontSize: 15, color: Palette.secondary },

    list: { borderRadius: 24, borderCurve: "continuous", backgroundColor: Palette.surface, paddingHorizontal: 14 },
    commentRow: { flexDirection: "row", gap: 12, paddingVertical: 14 },
    rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border },
    commentTop: { flexDirection: "row", alignItems: "baseline", gap: 8 },
    name: { flexShrink: 1, fontSize: 15, fontWeight: "700", color: Palette.ink },
    time: { fontSize: 13, color: Palette.secondary },
    body: { marginTop: 3, fontSize: 16, lineHeight: 22, color: Palette.ink },
    more: { width: 28, height: 28, alignItems: "center", justifyContent: "center" },

    modalBackdrop: { flex: 1, backgroundColor: "white" },
    modalCard: { flex: 1, backgroundColor: "white" },
    modalHeader: {
        paddingHorizontal: 20,
        paddingVertical: 18,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(0,0,0,0.08)",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    modalTitle: { fontSize: 17, fontWeight: "700" },
    modalClose: { fontSize: 17, fontWeight: "600", color: Palette.accent },

    catRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
    catChip: { borderRadius: 999, paddingHorizontal: 14, height: 36, justifyContent: "center", backgroundColor: Palette.inset },
    catChipActive: { backgroundColor: Palette.accent },
    catText: { fontWeight: "600", fontSize: 14, color: Palette.ink },

    reportInput: {
        borderRadius: 16,
        paddingHorizontal: 14,
        paddingVertical: 12,
        minHeight: 100,
        fontSize: 16,
        backgroundColor: Palette.background,
        marginTop: 6,
    },

    modalBtnGhost: { paddingHorizontal: 20, minHeight: 48, justifyContent: "center", borderRadius: 999, backgroundColor: Palette.accentSoft },
    modalBtnGhostText: { fontWeight: "600", fontSize: 16, color: Palette.accent },

    modalBtnPrimary: { paddingHorizontal: 22, minHeight: 48, justifyContent: "center", borderRadius: 999, backgroundColor: Palette.accent },
    modalBtnPrimaryText: { color: "white", fontWeight: "600", fontSize: 16 },
});
