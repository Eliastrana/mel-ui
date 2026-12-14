import React, { useEffect, useMemo, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Palette } from "@/constants/theme";
import dayjs from "@/utils/dayjsConfig";
import Glyph from "@/components/ui/Glyph";
import { Button, Tappable } from "@/components/ui/kit";
import PriceList from "@/components/booking/PriceList";
import PriceEstimate from "@/components/booking/PriceEstimate";
import BookingCalendar from "@/components/booking/BookingCalendar";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchBusyDays, hytteById, rangeLabel, submitBooking, useBookingPrices, useMyBookings, type HytteId } from "@/lib/booking";

type Props = {
    visible: boolean;
    hytte: HytteId;
    /** The days asked about in the chat (YYYY-MM-DD); picked in the calendar if they are free. */
    from: string;
    to: string;
    onClose: () => void;
};

/** The booking calendar and request form as a sheet, opened from Øyvind's answer. */
export default function BookingSheet({ visible, hytte, from, to, onClose }: Props) {
    const h = hytteById(hytte);
    const { user } = useAuth();
    const { prices } = useBookingPrices(h);
    const mineAll = useMyBookings();
    const [busy, setBusy] = useState<Set<string> | null>(null);
    const [start, setStart] = useState<string | null>(null);
    const [end, setEnd] = useState<string | null>(null);
    const [name, setName] = useState(user?.displayName ?? "");
    const [phone, setPhone] = useState("");
    const [message, setMessage] = useState("");
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    // Fresh busy days every time the sheet opens; the days from the chat are picked if they are all free.
    useEffect(() => {
        if (!visible || !h) return;
        let live = true;
        setSent(false);
        fetchBusyDays(h).then((b) => {
            if (!live) return;
            setBusy(b);
            let free = from >= dayjs().format("YYYY-MM-DD");
            for (let d = dayjs(from); free && !d.isAfter(dayjs(to), "day"); d = d.add(1, "day")) if (b.has(d.format("YYYY-MM-DD"))) free = false;
            setStart(free ? from : null);
            setEnd(free ? to : null);
        }).catch(() => live && setBusy(new Set()));
        return () => { live = false; };
    }, [visible, h, from, to]);

    const mine = useMemo(() => {
        const out = new Set<string>();
        for (const r of mineAll.filter((x) => x.hytte === hytte && x.status === "pending")) {
            for (let d = dayjs(r.startDate); !d.isAfter(dayjs(r.endDate), "day"); d = d.add(1, "day")) out.add(d.format("YYYY-MM-DD"));
        }
        return out;
    }, [mineAll, hytte]);

    if (!h) return null;

    /** Two taps pick a range; a range may not run over a booked day. */
    const pick = (d: string) => {
        setSent(false);
        if (!start || (start && end && start !== end) || d < start) { setStart(d); setEnd(d); return; }
        for (let x = dayjs(start); !x.isAfter(dayjs(d), "day"); x = x.add(1, "day")) {
            if (busy?.has(x.format("YYYY-MM-DD"))) { Alert.alert("Opptatt", "Det er opptatte dager mellom start og slutt. Velg et annet tidsrom."); setStart(d); setEnd(d); return; }
        }
        setEnd(d);
    };

    const valid = !!start && !!end && name.trim().length > 0 && !!busy;
    const send = async () => {
        if (!user || !start || !end || !valid || sending) return;
        setSending(true);
        try {
            await submitBooking(user.uid, { hytte: h.id, name, phone, message, startDate: start, endDate: end }, user.photoURL);
            setSent(true);
            setStart(null); setEnd(null); setMessage("");
        } catch {
            Alert.alert("Kunne ikke sende", "Prøv igjen om litt.");
        } finally {
            setSending(false);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Palette.background }} behavior={Platform.OS === "android" ? "height" : undefined}>
                <View style={styles.header}>
                    <Text style={styles.title} accessibilityRole="header">{h.name}</Text>
                    <Tappable accessibilityRole="button" accessibilityLabel="Lukk" onPress={onClose} style={styles.close}>
                        <Glyph sf="xmark" material="close" size={16} color={Palette.ink} weight="semibold" />
                    </Tappable>
                </View>
                <ScrollView automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
                    {prices.length ? (
                        <View style={styles.card}>
                            <PriceList prices={prices} />
                        </View>
                    ) : null}

                    <BookingCalendar busy={busy ?? new Set()} mine={mine} start={start} end={end} onPick={pick} initialMonth={from} />

                    {start && end ? <Text style={styles.chosen}>Valgt: {rangeLabel(start, end)}</Text> : <Text style={styles.hint}>Trykk på første dag, og så på siste dag, for å velge tidsrom.</Text>}

                    {start && end ? <PriceEstimate hytte={h.id} prices={prices} start={start} end={end} /> : null}

                    {!user ? (
                        <View style={styles.card}>
                            <Text style={[styles.hint, { paddingVertical: 8 }]}>Du må være logget inn for å sende en forespørsel.</Text>
                            <Button label="Logg inn" onPress={() => { onClose(); router.push("/(auth)/login"); }} style={{ marginBottom: 10 }} />
                        </View>
                    ) : sent ? (
                        <View style={[styles.card, { paddingVertical: 20, gap: 6 }]}>
                            <Text style={styles.sentTitle}>Forespørselen er sendt</Text>
                            <Text style={styles.hint}>Du får beskjed når den er godkjent eller avslått.</Text>
                            <Button label="Lukk" variant="soft" onPress={onClose} style={{ marginTop: 10 }} />
                        </View>
                    ) : (
                        <>
                            <View style={styles.card}>
                                <TextInput style={styles.input} placeholder="Navn" placeholderTextColor={Palette.secondary} value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" />
                                <View style={styles.sep} />
                                <TextInput style={styles.input} placeholder="Telefon (valgfritt)" placeholderTextColor={Palette.secondary} value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" />
                                <View style={styles.sep} />
                                <TextInput style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]} placeholder="Melding (valgfritt), for eksempel antall personer" placeholderTextColor={Palette.secondary} value={message} onChangeText={setMessage} maxLength={1000} multiline />
                            </View>
                            <Button label="Send forespørsel" onPress={send} loading={sending} disabled={!start || !valid} />
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 20, paddingBottom: 6 },
    title: { fontFamily: "Redaction-Bold", fontSize: 32, lineHeight: 36, letterSpacing: -0.5, color: Palette.ink },
    close: { width: 40, height: 40, borderRadius: 20, backgroundColor: Palette.surface, alignItems: "center", justifyContent: "center" },
    content: { padding: 16, gap: 16, paddingBottom: 60 },
    card: { backgroundColor: Palette.surface, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 6 },
    priceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10 },
    priceLabel: { fontSize: 16, color: Palette.ink, flex: 1, paddingRight: 10 },
    priceValue: { fontSize: 16, fontWeight: "700", color: Palette.accent },
    sep: { height: StyleSheet.hairlineWidth, backgroundColor: Palette.border },
    chosen: { fontSize: 17, fontWeight: "700", color: Palette.ink, textAlign: "center" },
    hint: { fontSize: 15, color: Palette.secondary, textAlign: "center" },
    input: { fontSize: 16, color: Palette.ink, paddingVertical: 12 },
    sentTitle: { fontSize: 18, fontWeight: "700", color: Palette.ink, textAlign: "center" },
});
