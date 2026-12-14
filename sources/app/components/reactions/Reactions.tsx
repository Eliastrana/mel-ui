// components/reactions/Reactions.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { selectionFeedback } from "@/lib/feedback";

import { useAuth } from "@/components/auth/AuthProvider";
import {
    subscribeReactions,
    toggleReaction,
    type ReactionDoc,
} from "@/lib/reactions";
import {
    subscribeMyComments,
    subscribeMyReactions,
    type MyComment,
    type MyReaction,
} from "@/lib/userActivity";
import {
    subscribePublicUsersProfiles,
    type PublicUser,
} from "@/lib/publicUsers";

// ---- Icons (RN) + web-path strings (for DB/web compatibility)
export const ICONS = {
    like: require("@/assets/reactions/like.png"),
    love: require("@/assets/reactions/hjerte.png"),
    funny: require("@/assets/reactions/omsorg.png"),
    wow: require("@/assets/reactions/wow.png"),
    clap: require("@/assets/reactions/latter.png"),
    comment_master: require("@/assets/reactions/looking.png"),
    reaction_master: require("@/assets/reactions/cool.png"),
} as const;

const BASE_REACTIONS = [
    { id: "like", iconSrc: "/reactions/like.png", label: "Likte" },
    { id: "love", iconSrc: "/reactions/hjerte.png", label: "Elsker" },
    { id: "funny", iconSrc: "/reactions/omsorg.png", label: "Omsorg" },
    { id: "wow", iconSrc: "/reactions/wow.png", label: "Wow" },
    { id: "clap", iconSrc: "/reactions/latter.png", label: "Latter" },
];

const COMMENT_BADGE_REACTION = {
    id: "comment_master",
    iconSrc: "/reactions/looking.png",
    label: "Ta en titt",
};

const REACTION_BADGE_REACTION = {
    id: "reaction_master",
    iconSrc: "/reactions/cool.png",
    label: "Kul",
};

const ALL_REACTIONS = [
    ...BASE_REACTIONS,
    COMMENT_BADGE_REACTION,
    REACTION_BADGE_REACTION,
] as const;

export const REACTION_LABELS: Record<string, string> = Object.fromEntries(ALL_REACTIONS.map((r) => [r.id, r.label]));

type UnlockType = "comments" | "reactions";

const SPECIAL_UNLOCK: Record<string, UnlockType> = {
    comment_master: "comments",
    reaction_master: "reactions",
};

const SPECIAL_REACTION_IDS = new Set(Object.keys(SPECIAL_UNLOCK));
const COMMENT_THRESHOLD = 10;
const REACTION_THRESHOLD = 10;

/** One reaction: springs up when tapped, shows a ring when it is yours, and a count underneath. */
function ReactionTile({ source, label, count, mine, locked, onPress }: { source: number; label: string; count: number; mine: boolean; locked: boolean; onPress: () => void }) {
    const scale = useSharedValue(1);
    const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}${count ? `, ${count}` : ""}${locked ? ", låst" : ""}`}
            accessibilityState={{ selected: mine }}
            style={styles.tile}
            onPressIn={() => { scale.value = withTiming(0.92, { duration: 90 }); }}
            onPress={() => {
                scale.value = withSequence(withTiming(1.08, { duration: 90 }), withTiming(1, { duration: 140 }));
                if (Platform.OS !== "web") void Haptics.impactAsync(mine ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                onPress();
            }}
        >
            <Animated.View style={[styles.tileFace, mine && styles.tileFaceMine, pop]}>
                <Image source={source} style={[styles.tileIcon, locked && { opacity: 0.3 }]} contentFit="contain" transition={120} />
                {locked ? <View style={styles.lockBadge}><Glyph sf="lock.fill" material="lock" size={10} color="#fff" /></View> : null}
                {count > 0 ? <View style={[styles.countBadge, mine && styles.countBadgeMine]}><Text style={styles.countText}>{count}</Text></View> : null}
            </Animated.View>
        </Pressable>
    );
}

function initials(name: string) {
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? "U") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function Reactions({ occurrenceId }: { occurrenceId: string }) {
    const { user, signInWithGoogle } = useAuth();

    const [reactionDocs, setReactionDocs] = useState<ReactionDoc[]>([]);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // unlock stats
    const [myComments, setMyComments] = useState<MyComment[]>([]);
    const [myReactions, setMyReactions] = useState<MyReaction[]>([]);

    // public users (name/photo)
    const [publicUsers, setPublicUsers] = useState<Map<string, PublicUser>>(
        new Map(),
    );

    const [unlockModal, setUnlockModal] = useState<UnlockType | null>(null);

    useEffect(() => subscribeReactions(occurrenceId, setReactionDocs), [occurrenceId]);

    useEffect(() => {
        const unsub = subscribePublicUsersProfiles(setPublicUsers);
        return () => unsub?.();
    }, []);

    useEffect(() => {
        if (!user) {
            setMyComments([]);
            setMyReactions([]);
            return;
        }
        const u1 = subscribeMyComments(user.uid, setMyComments);
        const u2 = subscribeMyReactions(user.uid, setMyReactions);
        return () => {
            u1?.();
            u2?.();
        };
    }, [user]);

    const commentCount = myComments.length;
    const reactionCount = myReactions.length;

    const hasCommentBadge = commentCount >= COMMENT_THRESHOLD;
    const hasReactionBadge = reactionCount >= REACTION_THRESHOLD;

    const commentProgress = Math.min(1, commentCount / COMMENT_THRESHOLD);
    const reactionsProgress = Math.min(1, reactionCount / REACTION_THRESHOLD);

    const reactionMap = useMemo(() => {
        const m = new Map<string, ReactionDoc>();
        for (const r of reactionDocs) m.set(r.id, r);
        return m;
    }, [reactionDocs]);

    const canUseReaction = (reactionId: string) => {
        const unlockType = SPECIAL_UNLOCK[reactionId];
        if (!unlockType) return true;
        if (unlockType === "comments") return hasCommentBadge;
        if (unlockType === "reactions") return hasReactionBadge;
        return false;
    };

    const activeReactions = useMemo(() => {
        return ALL_REACTIONS.map((r) => ({
            ...r,
            doc: reactionMap.get(r.id),
            count: reactionMap.get(r.id)?.users?.length ?? 0,
        })).filter((r) => r.count > 0);
    }, [reactionMap]);

    async function onPick(reactionId: string, iconSrc: string) {
        const unlockType = SPECIAL_UNLOCK[reactionId];

        if (!user) {
            await signInWithGoogle();
            return;
        }

        if (unlockType && !canUseReaction(reactionId)) {
            setUnlockModal(unlockType);
            return;
        }

        try {
            setErrorMsg(null);
            await toggleReaction(occurrenceId, reactionId, iconSrc, user.uid);
        } catch (e) {
            console.warn(e);
            setErrorMsg("Kunne ikke oppdatere reaksjonen.");
        }
    }

    const total = reactionDocs.reduce((n, r) => n + (r.users?.length ?? 0), 0);

    return (
        <View style={styles.wrap}>
            <View style={styles.head}>
                <View>
                    <Text style={styles.heading}>Hva synes du?</Text>
                    <Text style={styles.headingSub}>{total ? `${total} ${total === 1 ? "reaksjon" : "reaksjoner"}` : "Vær den første til å reagere"}</Text>
                </View>
                {total > 0 ? (
                    <Pressable accessibilityRole="button" onPress={() => { selectionFeedback(); router.push({ pathname: "/reactions/[occurrenceId]", params: { occurrenceId } }); }} hitSlop={10} style={styles.whoBtn}>
                        <Text style={styles.whoText}>Se hvem</Text>
                    </Pressable>
                ) : null}
            </View>

            <View style={styles.row}>
                {ALL_REACTIONS.map((r) => {
                    const users = reactionMap.get(r.id)?.users ?? [];
                    const unlockType = SPECIAL_UNLOCK[r.id];
                    const unlocked = !unlockType || (unlockType === "comments" ? hasCommentBadge : hasReactionBadge);
                    return (
                        <ReactionTile
                            key={r.id}
                            source={ICONS[r.id as keyof typeof ICONS]}
                            label={r.label}
                            count={users.length}
                            mine={!!user && users.includes(user.uid)}
                            locked={!unlocked}
                            onPress={() => onPick(r.id, r.iconSrc)}
                        />
                    );
                })}
            </View>

            {errorMsg && <Text style={styles.err}>{errorMsg}</Text>}

            {/* UNLOCK MODAL */}
            <Modal
                visible={!!unlockModal}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setUnlockModal(null)}
            >
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Lås opp spesial-reaksjon</Text>
                            <Pressable onPress={() => setUnlockModal(null)}>
                                <Text style={styles.modalClose}>Lukk</Text>
                            </Pressable>
                        </View>

                        <View style={{ padding: 12, gap: 10 }}>
                            {unlockModal === "comments" ? (
                                <>
                                    <Text>
                                        Låses opp når du har skrevet <Text style={{ fontWeight: "900" }}>{COMMENT_THRESHOLD}</Text> kommentarer.
                                    </Text>
                                    <Text style={{ opacity: 0.7 }}>
                                        Du har <Text style={{ fontWeight: "900" }}>{commentCount}</Text> så langt.
                                    </Text>
                                    <View style={styles.progressTrack}>
                                        <View style={[styles.progressFill, { width: `${commentProgress * 100}%` }]} />
                                    </View>
                                </>
                            ) : (
                                <>
                                    <Text>
                                        Låses opp når du har reagert på <Text style={{ fontWeight: "900" }}>{REACTION_THRESHOLD}</Text> saker.
                                    </Text>
                                    <Text style={{ opacity: 0.7 }}>
                                        Du har <Text style={{ fontWeight: "900" }}>{reactionCount}</Text> så langt.
                                    </Text>
                                    <View style={styles.progressTrack}>
                                        <View style={[styles.progressFill, { width: `${reactionsProgress * 100}%` }]} />
                                    </View>
                                </>
                            )}

                            <Text style={{ opacity: 0.7 }}>
                                Fortsett å være aktiv, så låser du den opp automatisk ✨
                            </Text>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { marginTop: 18, padding: 16, borderRadius: 24, borderCurve: "continuous", backgroundColor: Palette.surface, gap: 14 },
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    heading: { fontSize: 18, fontWeight: "800", letterSpacing: -0.3, color: Palette.ink },
    headingSub: { fontSize: 13, color: Palette.secondary, marginTop: 1 },
    whoBtn: { paddingHorizontal: 14, height: 32, borderRadius: 999, backgroundColor: Palette.accentSoft, justifyContent: "center" },
    whoText: { fontSize: 14, fontWeight: "600", color: Palette.accent },

    row: { flexDirection: "row", gap: 6 },
    tile: { flex: 1 },
    tileFace: { width: "100%", aspectRatio: 1, borderRadius: 18, borderCurve: "continuous", alignItems: "center", justifyContent: "center", backgroundColor: Palette.background, borderWidth: 2, borderColor: "transparent" },
    tileFaceMine: { backgroundColor: Palette.accentSoft, borderColor: Palette.accent },
    tileIcon: { width: "92%", height: "92%" },
    countBadge: { position: "absolute", top: -5, right: -4, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: Palette.ink, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: Palette.surface },
    countBadgeMine: { backgroundColor: Palette.accent },
    countText: { fontSize: 11, fontWeight: "800", color: "#fff", fontVariant: ["tabular-nums"] },
    lockBadge: { position: "absolute", right: -2, bottom: -2, width: 18, height: 18, borderRadius: 9, backgroundColor: Palette.ink, alignItems: "center", justifyContent: "center" },

    err: { color: "rgba(220,38,38,1)", fontSize: 12 },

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

    group: {
        borderBottomWidth: 1,
        borderBottomColor: "rgba(0,0,0,0.08)",
        paddingBottom: 12,
    },
    groupHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
    groupIcon: { width: 20, height: 20 },
    groupTitle: { fontWeight: "900" },

    userRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
    userName: { fontSize: 14 },

    avatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        overflow: "hidden",
        backgroundColor: "rgba(0,0,0,0.08)",
    },
    avatarImg: { width: "100%", height: "100%" },
    avatarFallback: { flex: 1, alignItems: "center", justifyContent: "center" },
    avatarFallbackText: { fontSize: 10, fontWeight: "900", opacity: 0.85 },

    progressTrack: {
        height: 8,
        borderRadius: 999,
        backgroundColor: "rgba(0,0,0,0.10)",
        overflow: "hidden",
    },
    progressFill: { height: "100%", borderRadius: 999, backgroundColor: "rgba(0,0,0,0.85)" },
});
