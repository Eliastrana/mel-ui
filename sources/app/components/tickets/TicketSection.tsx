import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { Button } from "@/components/ui/kit";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchSold, useMyTickets } from "@/lib/tickets";

type Props = { eventId: string; date: string; occurrenceId: string; startsAt: string; title?: string; price: number; types?: { name: string; price: number }[]; capacity?: number | null; showCounts?: boolean };

/** Ticket sales on the event page: what the user already has, and a card with the button to the page where tickets are picked. */
export default function TicketSection({ eventId, date, occurrenceId, startsAt, title, price, types: rawTypes, capacity, showCounts = true }: Props) {
    const { user } = useAuth();
    const { tickets, refresh } = useMyTickets();
    useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
    const [sold, setSold] = useState<number | null>(null);
    const mine = tickets.filter((t) => t.occurrenceId === occurrenceId);
    const types = rawTypes?.length ? rawTypes : [{ name: "Billett", price }];

    const load = useCallback(() => { fetchSold([occurrenceId]).then((m) => setSold(m[occurrenceId] ?? 0)).catch(() => {}); }, [occurrenceId]);
    useEffect(load, [load]);

    const out = capacity ? (sold ?? 0) >= capacity : false;
    const people = mine.reduce((n, t) => n + t.count, 0);
    const lines = new Map<string, number>();
    mine.forEach((t) => t.items.forEach((i) => lines.set(i.type, (lines.get(i.type) ?? 0) + i.qty)));
    const summary = [...lines].map(([k, q]) => `${q} × ${k}`).join("  ·  ");

    const open = () => {
        if (!user) { router.push("/(auth)/login"); return; }
        router.push({ pathname: "/billett/kjop", params: { eventId, date, occurrenceId, startsAt, title: title ?? "", types: JSON.stringify(types), price: String(price), capacity: capacity ? String(capacity) : "", showCounts: showCounts ? "1" : "0" } });
    };

    if (mine.length > 0) {
        return (
            <View style={[styles.wrap, styles.have]}>
                <View style={styles.haveHead}>
                    <View style={styles.check}><Glyph sf="checkmark" material="check" size={18} color="#fff" weight="bold" /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.haveTitle}>Du har billett</Text>
                        <Text style={styles.haveSub}>{people} {people === 1 ? "person" : "personer"}{summary ? `  ·  ${summary}` : ""}</Text>
                    </View>
                </View>
                <Button label="Vis billett" onPress={() => router.push("/billett")} />
                <View style={styles.sep} />
                <Text style={styles.more}>Trenger du flere billetter?</Text>
                <Button label={out ? "Utsolgt" : "Kjøp flere billetter"} variant="soft" onPress={open} disabled={out} style={styles.moreBtn} />
            </View>
        );
    }
    return (
        <View style={[styles.wrap, styles.card]}>
            <Text style={styles.title}>Dette arrangementet krever billett</Text>
            <Button label={out ? "Utsolgt" : "Kjøp billetter"} onPress={open} disabled={out} />
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { marginTop: 16 },
    have: { backgroundColor: Palette.accentSoft, borderRadius: 28, borderCurve: "continuous", padding: 18, gap: 14 },
    haveHead: { flexDirection: "row", alignItems: "center", gap: 12 },
    check: { width: 36, height: 36, borderRadius: 18, backgroundColor: Palette.accent, alignItems: "center", justifyContent: "center" },
    haveTitle: { fontFamily: "Redaction-Bold", fontSize: 26, lineHeight: 30, color: Palette.ink },
    haveSub: { fontSize: 15, color: Palette.ink, marginTop: 2 },
    sep: { height: StyleSheet.hairlineWidth, backgroundColor: Palette.accent, opacity: 0.4, marginTop: 2 },
    more: { fontSize: 17, fontWeight: "700", color: Palette.ink },
    moreBtn: { backgroundColor: "rgba(255,255,255,0.7)" },
    card: { backgroundColor: Palette.surface, borderRadius: 28, borderCurve: "continuous", padding: 20, gap: 16 },
    title: { fontFamily: "Redaction-Bold", fontSize: 28, lineHeight: 32, color: Palette.ink, letterSpacing: -0.3 },
});
