import { ymd } from "./carpoolShared";
import { Palette } from "@/constants/theme";
// CarpoolEditModal.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";

import {
    CARPOOL_PLACES,
    type CarpoolPlace,
    type CarpoolTrip,
    updateCarpoolTrip,
} from "@/lib/carpool";
import { dateLocale } from "@/lib/i18n";

function pad2(n: number) {
    return String(n).padStart(2, "0");
}
function toHHMM(d: Date) {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function parseYYYYMMDDToDate(value: string) {
    // safer parse: use noon to avoid timezone edges
    const d = new Date(`${value}T12:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
}
function parseHHMMToDate(hhmm: string, base: Date) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
    if (!m) return new Date(base);
    const h = Number(m[1]);
    const min = Number(m[2]);
    const d = new Date(base);
    d.setHours(Math.max(0, Math.min(23, h)));
    d.setMinutes(Math.max(0, Math.min(59, min)));
    d.setSeconds(0);
    d.setMilliseconds(0);
    return d;
}

export default function CarpoolEditModal({
                                             visible,
                                             trip,
                                             onClose,
                                         }: {
    visible: boolean;
    trip: CarpoolTrip | null;
    onClose: () => void;
}) {
    const isDark = false;

    const [from, setFrom] = useState<CarpoolPlace | "">("");
    const [to, setTo] = useState<CarpoolPlace | "">("");

    // Date
    const [dateObj, setDateObj] = useState<Date>(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [date, setDate] = useState(""); // YYYY-MM-DD

    // Times
    const [departObj, setDepartObj] = useState<Date>(new Date());
    const [arriveObj, setArriveObj] = useState<Date>(new Date());
    const [showDepartPicker, setShowDepartPicker] = useState(false);
    const [showArrivePicker, setShowArrivePicker] = useState(false);

    const [time, setTime] = useState(""); // HH:MM
    const [arrivalTime, setArrivalTime] = useState(""); // HH:MM

    const [seats, setSeats] = useState("3");
    const [note, setNote] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!visible || !trip) return;

        setFrom(trip.from);
        setTo(trip.to);

        setDate(trip.date || "");
        const parsedDate = trip.date ? parseYYYYMMDDToDate(trip.date) : null;
        const baseDate = parsedDate ?? new Date();
        setDateObj(baseDate);

        const baseTime = new Date(baseDate);
        baseTime.setSeconds(0);
        baseTime.setMilliseconds(0);

        const dep = trip.time ? parseHHMMToDate(trip.time, baseTime) : new Date(baseTime);
        setDepartObj(dep);
        setTime(trip.time || "");

        const arr = trip.arrivalTime ? parseHHMMToDate(trip.arrivalTime, baseTime) : new Date(baseTime);
        setArriveObj(arr);
        setArrivalTime(trip.arrivalTime || "");

        setSeats(String(trip.seats ?? 3));
        setNote(trip.note ?? "");

        setError(null);
        setSubmitting(false);

        setShowDatePicker(false);
        setShowDepartPicker(false);
        setShowArrivePicker(false);
    }, [visible, trip]);

    const arrivalOptions = useMemo(() => CARPOOL_PLACES.filter((p) => p !== from), [from]);

    function handleClose() {
        if (submitting) return;
        setError(null);
        onClose();
    }

    function onChangeDate(e: DateTimePickerEvent, selected?: Date) {
        if (Platform.OS !== "ios") setShowDatePicker(false);
        if (e.type === "dismissed") return;

        const d = selected ?? dateObj;
        setDateObj(d);
        setDate(ymd(d));

        // Keep same times but move their "base date"
        const dep = new Date(d);
        dep.setHours(departObj.getHours(), departObj.getMinutes(), 0, 0);
        setDepartObj(dep);

        const arr = new Date(d);
        arr.setHours(arriveObj.getHours(), arriveObj.getMinutes(), 0, 0);
        setArriveObj(arr);
    }

    function onChangeDepart(e: DateTimePickerEvent, selected?: Date) {
        if (Platform.OS !== "ios") setShowDepartPicker(false);
        if (e.type === "dismissed") return;

        const picked = selected ?? departObj;
        const next = new Date(dateObj);
        next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
        setDepartObj(next);
        setTime(toHHMM(next));
    }

    function onChangeArrive(e: DateTimePickerEvent, selected?: Date) {
        if (Platform.OS !== "ios") setShowArrivePicker(false);
        if (e.type === "dismissed") return;

        const picked = selected ?? arriveObj;
        const next = new Date(dateObj);
        next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
        setArriveObj(next);
        setArrivalTime(toHHMM(next));
    }

    async function handleSubmit() {
        if (!trip) return;
        setError(null);

        if (!from || !to) return setError("Velg både avreisested og destinasjon.");
        if (from === to) return setError("Avreisested og destinasjon kan ikke være det samme.");
        if (!date) return setError("Velg dato.");
        if (!time) return setError("Velg tidspunkt for avreise.");
        if (!arrivalTime) return setError("Velg tidspunkt for ankomst.");

        const seatsNum = Number(seats);
        if (!Number.isFinite(seatsNum) || seatsNum < 1) return setError("Antall plasser må være minst 1.");

        try {
            setSubmitting(true);

            await updateCarpoolTrip({
                id: trip.id,
                from: from as CarpoolPlace,
                to: to as CarpoolPlace,
                date,
                time,
                arrivalTime,
                seats: seatsNum,
                note,
            });

            onClose();
        } catch (e: any) {
            console.error(e);
            setError(e?.message ?? "Kunne ikke oppdatere tur. Prøv igjen.");
        } finally {
            setSubmitting(false);
        }
    }

    if (!trip) return null;

    const dateLabel = date
        ? dateObj.toLocaleDateString(dateLocale(), { day: "2-digit", month: "2-digit", year: "numeric" })
        : "Velg dato";

    const departLabel = time ? time : "Velg tidspunkt";
    const arriveLabel = arrivalTime ? arrivalTime : "Velg tidspunkt";

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
            <KeyboardAvoidingView
                style={styles.backdrop}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={Platform.OS === "ios" ? 24 : 0}
            >
                <View style={[styles.sheet, isDark && styles.sheetDark]}>
                    <View style={styles.header}>
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.title, isDark && styles.titleDark]}>Rediger samkjøring</Text>
                            <Text style={[styles.subtitle, isDark && styles.subtitleDark]}>
                                Oppdater tidspunkt, plasser eller rute for turen din.
                            </Text>
                        </View>

                        <Pressable onPress={handleClose} style={styles.closeBtn}>
                            <Text style={styles.closeText}>Avbryt</Text>
                        </Pressable>
                    </View>

                    <ScrollView
                        contentContainerStyle={[styles.content, { paddingBottom: 140 }]}
                        keyboardShouldPersistTaps="handled"
                    >
                        {!!error && (
                            <View style={[styles.errorBox, isDark && styles.errorBoxDark]}>
                                <Text style={[styles.errorText, isDark && styles.errorTextDark]}>{error}</Text>
                            </View>
                        )}

                        <Text style={[styles.label, isDark && styles.labelDark]}>Fra</Text>
                        <View style={[styles.pickerWrap, isDark && styles.pickerWrapDark]}>
                            <Picker
                                selectedValue={from}
                                onValueChange={(v) => {
                                    const vv = v as CarpoolPlace | "";
                                    setFrom(vv);
                                    if (vv && vv === to) setTo("");
                                }}
                                style={styles.picker}
                                itemStyle={styles.pickerItem}
                                dropdownIconColor={Palette.ink}
                            >
                                <Picker.Item label="Velg avreisested" value="" color={Palette.ink} />
                                {CARPOOL_PLACES.map((p) => (
                                    <Picker.Item key={p} label={p} value={p} color={Palette.ink} />
                                ))}
                            </Picker>
                        </View>

                        <Text style={[styles.label, isDark && styles.labelDark]}>Til</Text>
                        <View style={[styles.pickerWrap, isDark && styles.pickerWrapDark]}>
                            <Picker
                                selectedValue={to}
                                onValueChange={(v) => setTo(v as CarpoolPlace | "")}
                                style={styles.picker}
                                itemStyle={styles.pickerItem}
                                dropdownIconColor={Palette.ink}
                            >
                                <Picker.Item label="Velg destinasjon" value="" color={Palette.ink} />
                                {arrivalOptions.map((p) => (
                                    <Picker.Item key={p} label={p} value={p} color={Palette.ink} />
                                ))}
                            </Picker>
                        </View>

                        <Text style={[styles.label, isDark && styles.labelDark]}>Dato</Text>
                        <Pressable onPress={() => setShowDatePicker(true)} style={[styles.input, styles.fakeInput]}>
                            <Text style={styles.fakeText}>{dateLabel}</Text>
                        </Pressable>

                        {showDatePicker && (
                            <View style={styles.pickerInlineWrap}>
                                <DateTimePicker
                                    value={dateObj}
                                    mode="date"
                                    display={Platform.OS === "ios" ? "inline" : "default"}
                                    onChange={onChangeDate}
                                    themeVariant="light"
                                />
                                {Platform.OS === "ios" && (
                                    <Pressable onPress={() => setShowDatePicker(false)} style={styles.doneBtn}>
                                        <Text style={styles.doneText}>Ferdig</Text>
                                    </Pressable>
                                )}
                            </View>
                        )}

                        <Text style={[styles.label, isDark && styles.labelDark]}>Avreise</Text>
                        <Pressable onPress={() => setShowDepartPicker(true)} style={[styles.input, styles.fakeInput]}>
                            <Text style={styles.fakeText}>{departLabel}</Text>
                        </Pressable>
                        {showDepartPicker && (
                            <View style={styles.pickerInlineWrap}>
                                <DateTimePicker
                                    value={departObj}
                                    mode="time"
                                    display={Platform.OS === "ios" ? "spinner" : "default"}
                                    onChange={onChangeDepart}
                                    is24Hour
                                    themeVariant="light"
                                />
                                {Platform.OS === "ios" && (
                                    <Pressable onPress={() => setShowDepartPicker(false)} style={styles.doneBtn}>
                                        <Text style={styles.doneText}>Ferdig</Text>
                                    </Pressable>
                                )}
                            </View>
                        )}

                        <Text style={[styles.label, isDark && styles.labelDark]}>Ankomst</Text>
                        <Pressable onPress={() => setShowArrivePicker(true)} style={[styles.input, styles.fakeInput]}>
                            <Text style={styles.fakeText}>{arriveLabel}</Text>
                        </Pressable>
                        {showArrivePicker && (
                            <View style={styles.pickerInlineWrap}>
                                <DateTimePicker
                                    value={arriveObj}
                                    mode="time"
                                    display={Platform.OS === "ios" ? "spinner" : "default"}
                                    onChange={onChangeArrive}
                                    is24Hour
                                    themeVariant="light"
                                />
                                {Platform.OS === "ios" && (
                                    <Pressable onPress={() => setShowArrivePicker(false)} style={styles.doneBtn}>
                                        <Text style={styles.doneText}>Ferdig</Text>
                                    </Pressable>
                                )}
                            </View>
                        )}

                        <Text style={[styles.label, isDark && styles.labelDark]}>Ledige plasser</Text>
                        <TextInput
                            value={seats}
                            onChangeText={setSeats}
                            keyboardType="number-pad"
                            style={[styles.input, styles.smallInput, isDark && styles.inputDark]}
                        />

                        <View style={[styles.infoBox, isDark && styles.infoBoxDark]}>
                            <Text style={[styles.infoTitle, isDark && styles.infoTitleDark]}>Coverbilde</Text>
                            <Text style={[styles.infoText, isDark && styles.infoTextDark]}>
                                Coverbildet kan ikke endres her ennå. Slett turen og opprett en ny hvis du vil bytte bilde.
                            </Text>
                        </View>

                        <Text style={[styles.label, isDark && styles.labelDark]}>Tilleggsinfo (valgfritt)</Text>
                        <TextInput
                            value={note}
                            onChangeText={setNote}
                            placeholder="F.eks. hvor du plukker opp folk, bagasje, etc."
                            placeholderTextColor={isDark ? Palette.secondary : "#94a3b8"}
                            style={[styles.input, styles.textarea, isDark && styles.inputDark]}
                            multiline
                        />

                        <View style={styles.actions}>

                            <Pressable
                                onPress={handleSubmit}
                                disabled={submitting}
                                style={({ pressed }) => [
                                    styles.btnPrimary,
                                    pressed && { opacity: 0.85 },
                                    submitting && { opacity: 0.6 },
                                ]}
                            >
                                {submitting ? <ActivityIndicator color={Palette.surface} /> : <Text style={styles.btnPrimaryText}>Oppdater tur</Text>}
                            </Pressable>
                        </View>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: Palette.surface },
    sheet: {
        flex: 1,
        backgroundColor: Palette.surface,
    },
    sheetDark: { backgroundColor: Palette.ink },

    header: {
        paddingHorizontal: 20,
        paddingTop: 22,
        paddingBottom: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5, color: Palette.ink },
    titleDark: { color: Palette.surface },
    subtitle: { marginTop: 4, fontSize: 14, color: Palette.secondary },
    subtitleDark: { color: "#cbd5e1" },

    closeBtn: { padding: 6 },
    closeText: { fontSize: 17, color: Palette.accent, fontWeight: "600" },
    closeTextDark: { color: Palette.border },

    content: { padding: 20, gap: 10 },

    errorBox: { padding: 10, borderRadius: 14, backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca" },
    errorBoxDark: { backgroundColor: "rgba(127,29,29,0.35)", borderColor: "rgba(252,165,165,0.35)" },
    errorText: { color: "#b91c1c", fontWeight: "800", fontSize: 12 },
    errorTextDark: { color: "#fecaca" },

    label: { fontSize: 14, fontWeight: "600", color: Palette.secondary, marginTop: 8 },
    labelDark: { color: Palette.border },

    pickerWrap: {
        borderRadius: 16,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: Palette.background,
    },
    pickerWrapDark: { borderColor: Palette.ink, backgroundColor: "#0b0f1a" },
    picker: { color: Palette.ink, height: 132 },
    pickerItem: { color: Palette.ink, fontSize: 17, height: 132 },

    input: {
        borderRadius: 16,
        borderCurve: "continuous",
        paddingHorizontal: 14,
        minHeight: 48,
        paddingVertical: 12,
        fontSize: 16,
        color: Palette.ink,
        backgroundColor: Palette.background,
        fontWeight: "500",
    },
    inputDark: { borderColor: Palette.ink, color: Palette.surface, backgroundColor: "#0b0f1a" },

    fakeInput: { justifyContent: "center" },
    fakeText: { color: Palette.ink, fontWeight: "500", fontSize: 16 },

    pickerInlineWrap: {
        borderRadius: 16,
        padding: 8,
        backgroundColor: Palette.background,
    },
    doneBtn: {
        alignSelf: "flex-end",
        marginTop: 8,
        borderRadius: 999,
        paddingHorizontal: 16,
        paddingVertical: 9,
        backgroundColor: Palette.accent,
    },
    doneText: { color: Palette.surface, fontWeight: "700", fontSize: 12 },

    smallInput: { width: 90 },
    textarea: { minHeight: 90, textAlignVertical: "top" },

    infoBox: { borderRadius: 14, padding: 12, backgroundColor: Palette.background, borderWidth: 1, borderColor: Palette.border, gap: 6 },
    infoBoxDark: { backgroundColor: "rgba(15,23,42,0.6)", borderColor: Palette.ink },
    infoTitle: { fontWeight: "700", color: Palette.ink },
    infoTitleDark: { color: Palette.surface },
    infoText: { color: Palette.secondary, fontWeight: "600", fontSize: 12, lineHeight: 17 },
    infoTextDark: { color: "#cbd5e1" },

    actions: { marginTop: 16 },

    btnOutline: { borderRadius: 999, minHeight: 50, justifyContent: "center", paddingHorizontal: 22, backgroundColor: Palette.accentSoft },
    btnOutlineText: { fontWeight: "600", fontSize: 16, color: Palette.accent },

    btnPrimary: { borderRadius: 999, minHeight: 52, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, backgroundColor: Palette.accent },
    btnPrimaryText: { color: Palette.surface, fontWeight: "600", fontSize: 16 },
});
