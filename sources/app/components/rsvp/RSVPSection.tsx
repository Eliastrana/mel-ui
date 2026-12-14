import { Palette } from "@/constants/theme";
// components/rsvp/RSVPSection.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { Image } from "expo-image";
import { Button, Tappable, cardShadow } from "@/components/ui/kit";
import { useAuth } from "@/components/auth/AuthProvider";
import { addRSVP, hasRSVP, removeRSVP } from "@/lib/rsvp";
import type { QueryDocumentSnapshot, DocumentData } from "firebase/firestore";
import {Attendee, countAttendees, fetchAttendeesPage} from "@/lib/attendees";

type PageCursor = QueryDocumentSnapshot<DocumentData> | null;

export default function RSVPSection({
                                        occurrenceId,
                                        eventTitle,
                                        ticketed = false,
                                    }: {
    occurrenceId: string;
    eventTitle?: string | null;
    /** A ticket event: no sign-up button here (people say they come after buying), only those who did. */
    ticketed?: boolean;
}) {
    const { user, signInWithGoogle } = useAuth();
    const pageSize = 5;

    const [attendees, setAttendees] = useState<Attendee[]>([]);
    const [cursor, setCursor] = useState<PageCursor>(null);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);

    const [rsvping, setRsvping] = useState(false);
    const [already, setAlready] = useState(false);
    const [total, setTotal] = useState<number | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Load first page + count
    useEffect(() => {
        let active = true;

        (async () => {
            setLoading(true);
            setErrorMsg(null);

            try {
                const [{ items, nextCursor }, totalCount] = await Promise.all([
                    fetchAttendeesPage(occurrenceId, pageSize),
                    countAttendees(occurrenceId),
                ]);

                if (!active) return;

                setAttendees(items);
                setCursor(nextCursor ?? null);
                // Only offer "Vis flere" when there really are more people than are shown.
                setHasMore(totalCount > items.length);
                setTotal(totalCount);
            } catch {
                if (active) setErrorMsg("Kunne ikke laste påmeldte.");
            } finally {
                if (active) setLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, [occurrenceId]);

    // Check if current user has RSVP
    useEffect(() => {
        let active = true;

        (async () => {
            if (!user) {
                setAlready(false);
                return;
            }
            try {
                const ok = await hasRSVP(occurrenceId, user.uid);
                if (active) setAlready(ok);
            } catch {
                // ignore
            }
        })();

        return () => {
            active = false;
        };
    }, [occurrenceId, user]);

    const toggleRSVP = async () => {
        if (!user) return signInWithGoogle();

        setRsvping(true);
        setErrorMsg(null);

        try {
            if (already) {
                await removeRSVP(occurrenceId, user.uid);

                setAlready(false);
                setAttendees((prev) => prev.filter((a) => a.id !== user.uid));
                setTotal((t) => Math.max(0, (t ?? 1) - 1));
            } else {
                await addRSVP(occurrenceId, user.uid, {
                    displayName: user.displayName,
                    email: user.email,
                    photoURL: user.photoURL,
                    eventTitle: eventTitle ?? null,
                });

                setAlready(true);
                setAttendees((prev) => [
                    {
                        id: user.uid,
                        displayName: user.displayName ?? "Ukjent",
                        email: user.email ?? "",
                        photoURL: user.photoURL ?? null,
                        createdAt: new Date(),
                    },
                    ...prev.filter((a) => a.id !== user.uid),
                ]);
                setTotal((t) => (t ?? 0) + 1);
            }
        } catch {
            setErrorMsg("Kunne ikke oppdatere påmelding.");
        } finally {
            setRsvping(false);
        }
    };

    const loadMore = async () => {
        if (!hasMore || !cursor) return;

        try {
            const { items, nextCursor } = await fetchAttendeesPage(
                occurrenceId,
                pageSize,
                cursor,
            );

            const shown = attendees.length + items.length;
            setAttendees((prev) => [...prev, ...items]);
            setCursor(nextCursor ?? null);
            setHasMore(items.length > 0 && shown < (total ?? 0));
        } catch {
            setErrorMsg("Kunne ikke laste flere.");
        }
    };

    const countLabel = useMemo(() => {
        if (total == null) return "";
        if (total === 0) return "Ingen påmeldte ennå";
        if (total === 1) return "1 påmeldt";
        return `${total} påmeldte`;
    }, [total]);

    const buttonLabel = rsvping
        ? "Oppdaterer…"
        : !user
            ? "Logg inn for å melde deg på"
            : already
                ? "Meld meg av"
                : "Meld deg på";

    const stack = attendees.slice(0, 5);
    const extra = total != null ? Math.max(0, total - stack.length) : 0;

    if (ticketed && !loading && (total ?? 0) === 0 && attendees.length === 0) return null;
    return (
        <View style={[styles.card, cardShadow]}>
            <View style={styles.headerRow}>
                <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.h3}>{ticketed ? "Kommer" : "Påmelding"}</Text>
                    <Text style={styles.count}>{countLabel}</Text>
                </View>
                {stack.length > 0 ? (
                    <View style={styles.stack}>
                        {stack.map((a, i) => (
                            <View key={a.id} style={[styles.stackAvatar, { marginLeft: i === 0 ? 0 : -10, zIndex: stack.length - i }]}>
                                {a.photoURL ? (
                                    <Image source={{ uri: a.photoURL }} style={styles.avatarImg} contentFit="cover" />
                                ) : (
                                    <View style={styles.avatarFallback}><Text style={styles.initial}>{(a.displayName?.[0] ?? "U").toUpperCase()}</Text></View>
                                )}
                            </View>
                        ))}
                        {extra > 0 ? <Text style={styles.more}>+{extra}</Text> : null}
                    </View>
                ) : null}
            </View>

            {ticketed ? null : (
                <Button
                    label={buttonLabel}
                    variant={already ? "soft" : "primary"}
                    onPress={() => { if (!rsvping) void toggleRSVP(); }}
                    style={rsvping ? { opacity: 0.6 } : undefined}
                />
            )}

            {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}

            {loading ? (
                <ActivityIndicator color={Palette.accent} style={{ paddingVertical: 8 }} />
            ) : attendees.length > 0 ? (
                <View style={styles.list}>
                    {attendees.map((a, i) => (
                        <View key={a.id} style={[styles.row, i > 0 && styles.rowBorder]}>
                            <View style={styles.avatar}>
                                {a.photoURL ? (
                                    <Image source={{ uri: a.photoURL }} style={styles.avatarImg} contentFit="cover" />
                                ) : (
                                    <View style={styles.avatarFallback}><Text style={styles.initial}>{(a.displayName?.[0] ?? "U").toUpperCase()}</Text></View>
                                )}
                            </View>
                            <Text numberOfLines={1} style={styles.name}>{a.displayName}{user?.uid === a.id ? " (deg)" : ""}</Text>
                        </View>
                    ))}
                </View>
            ) : null}

            {hasMore && (total ?? 0) > attendees.length ? (
                <Tappable accessibilityRole="button" onPress={loadMore} style={styles.moreBtn}>
                    <Text style={styles.moreBtnText}>Vis flere</Text>
                </Tappable>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: { marginTop: 16, borderRadius: 24, borderCurve: "continuous", padding: 16, gap: 14, backgroundColor: Palette.surface },
    headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    h3: { fontSize: 20, fontWeight: "800", letterSpacing: -0.4, color: Palette.ink },
    count: { fontSize: 14, color: Palette.secondary },
    stack: { flexDirection: "row", alignItems: "center" },
    stackAvatar: { width: 32, height: 32, borderRadius: 16, overflow: "hidden", borderWidth: 2, borderColor: Palette.surface },
    more: { marginLeft: 8, fontSize: 14, fontWeight: "700", color: Palette.secondary },
    error: { color: "#B3261E", fontSize: 14 },
    list: { borderRadius: 16, borderCurve: "continuous", backgroundColor: Palette.background, paddingHorizontal: 12 },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
    rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border },
    avatar: { width: 34, height: 34, borderRadius: 17, overflow: "hidden" },
    avatarImg: { width: "100%", height: "100%" },
    avatarFallback: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center", backgroundColor: Palette.accentSoft },
    initial: { fontSize: 13, fontWeight: "700", color: Palette.accent },
    name: { flex: 1, fontSize: 16, fontWeight: "600", color: Palette.ink },
    moreBtn: { alignSelf: "center", paddingVertical: 4 },
    moreBtnText: { fontSize: 15, fontWeight: "600", color: Palette.accent },
});
