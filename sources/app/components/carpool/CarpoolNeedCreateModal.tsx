import { ymd } from "./carpoolShared";
import { Palette } from "@/constants/theme";
// CarpoolNeedCreateModal.tsx
import React, { useState } from "react";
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

import { CARPOOL_PLACES, type CarpoolPlace } from "@/lib/carpool";
import { createCarpoolNeed } from "@/lib/carpoolNeeds";
import { useAuth } from "@/components/auth/AuthProvider";
import { dateLocale } from "@/lib/i18n";

function pad2(n: number) {
    return String(n).padStart(2, "0");
}
function toHHMM(d: Date) {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export default function CarpoolNeedCreateModal({
                                                   visible,
                                                   onClose,
                                               }: {
    visible: boolean;
    onClose: () => void;
}) {
    const isDark = false;
    const { user } = useAuth();

    const [from, setFrom] = useState<CarpoolPlace | "">("");
    const [to, setTo] = useState<CarpoolPlace | "">("");

    // Date
    const [dateObj, setDateObj] = useState<Date>(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [date, setDate] = useState(() => ymd(new Date())); // YYYY-MM-DD, defaults to today

    // Time
    const [timeObj, setTimeObj] = useState<Date>(new Date());
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [time, setTime] = useState(""); // HH:MM

    const [seatsNeeded, setSeatsNeeded] = useState("1");
    const [note, setNote] = useState("");
    const [phone, setPhone] = useState<string>(user?.phoneNumber ?? "");

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const arrivalOptions = CARPOOL_PLACES.filter((p) => p !== from);

    function reset() {
        const now = new Date();
        now.setSeconds(0);
        now.setMilliseconds(0);

        setFrom("");
        setTo("");

        setDateObj(now);
        setShowDatePicker(false);
        setDate(ymd(now));

        setTimeObj(now);
        setShowTimePicker(false);
        setTime("");

        setSeatsNeeded("1");
        setNote("");
        setPhone(user?.phoneNumber ?? "");
        setSubmitting(false);
        setError(null);
    }

    function handleClose() {
        if (submitting) return;
        reset();
        onClose();
    }

    function onChangeDate(e: DateTimePickerEvent, selected?: Date) {
        if (Platform.OS !== "ios") setShowDatePicker(false);
        if (e.type === "dismissed") return;

        const d = selected ?? dateObj;
        setDateObj(d);
        setDate(ymd(d));
    }

    function onChangeTime(e: DateTimePickerEvent, selected?: Date) {
        if (Platform.OS !== "ios") setShowTimePicker(false);
        if (e.type === "dismissed") return;

        const picked = selected ?? timeObj;
        const next = new Date(dateObj);
        next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
        setTimeObj(next);
        setTime(toHHMM(next));
    }

    async function handleSubmit() {
        setError(null);

        if (!from || !to) return setError("Velg både avreisested og destinasjon.");
        if (from === to) return setError("Avreisested og destinasjon kan ikke være det samme.");
        if (!date) return setError("Velg dato.");
        if (!time) return setError("Velg tidspunkt.");

        const seatsNum = Number(seatsNeeded);
        if (!Number.isFinite(seatsNum) || seatsNum < 1) return setError("Antall personer må være minst 1.");

        try {
            setSubmitting(true);

            await createCarpoolNeed({
                from: from as CarpoolPlace,
                to: to as CarpoolPlace,
                date,
                time,
                seatsNeeded: seatsNum,
                note,
                phoneNumber: phone.trim() || null,
            });

            reset();
            onClose();
        } catch (e: any) {
            console.error(e);
            setError(e?.message ?? "Kunne ikke lagre forespørsel. Prøv igjen.");
        } finally {
            setSubmitting(false);
        }
    }

    const dateLabel = date
        ? dateObj.toLocaleDateString(dateLocale(), { day: "2-digit", month: "2-digit", year: "numeric" })
        : "Velg dato";

    const timeLabel = time ? time : "Velg tidspunkt";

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
                            <Text style={[styles.title, isDark && styles.titleDark]}>Jeg trenger skyss</Text>
                            <Text style={[styles.subtitle, isDark && styles.subtitleDark]}>
                                Si fra hvor og når du trenger skyss, så kan andre tilby plass.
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
                                <Picker.Item label="Velg hvor du reiser fra" value="" color={Palette.ink} />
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
                                    minimumDate={new Date()}
                                    themeVariant="light"
                                />
                                {Platform.OS === "ios" && (
                                    <Pressable onPress={() => setShowDatePicker(false)} style={styles.doneBtn}>
                                        <Text style={styles.doneText}>Ferdig</Text>
                                    </Pressable>
                                )}
                            </View>
                        )}

                        <Text style={[styles.label, isDark && styles.labelDark]}>Tidspunkt</Text>
                        <Pressable onPress={() => setShowTimePicker(true)} style={[styles.input, styles.fakeInput]}>
                            <Text style={styles.fakeText}>{timeLabel}</Text>
                        </Pressable>
                        {showTimePicker && (
                            <View style={styles.pickerInlineWrap}>
                                <DateTimePicker
                                    value={timeObj}
                                    mode="time"
                                    display={Platform.OS === "ios" ? "spinner" : "default"}
                                    onChange={onChangeTime}
                                    is24Hour
                                    themeVariant="light"
                                />
                                {Platform.OS === "ios" && (
                                    <Pressable onPress={() => setShowTimePicker(false)} style={styles.doneBtn}>
                                        <Text style={styles.doneText}>Ferdig</Text>
                                    </Pressable>
                                )}
                            </View>
                        )}

                        <Text style={[styles.label, isDark && styles.labelDark]}>Hvor mange personer</Text>
                        <TextInput
                            value={seatsNeeded}
                            onChangeText={setSeatsNeeded}
                            keyboardType="number-pad"
                            style={[styles.input, styles.smallInput, isDark && styles.inputDark]}
                        />

                        <Text style={[styles.label, isDark && styles.labelDark]}>Telefonnummer (valgfritt)</Text>
                        <TextInput
                            value={phone}
                            onChangeText={setPhone}
                            placeholder="900 00 000"
                            placeholderTextColor={isDark ? Palette.secondary : "#94a3b8"}
                            style={[styles.input, isDark && styles.inputDark]}
                            keyboardType="phone-pad"
                        />
                        <Text style={[styles.help, isDark && styles.helpDark]}>
                            Dette nummeret vises i forespørselen og kan trykkes på for å ringe deg.
                        </Text>

                        <Text style={[styles.label, isDark && styles.labelDark]}>Tilleggsinfo (valgfritt)</Text>
                        <TextInput
                            value={note}
                            onChangeText={setNote}
                            placeholder="F.eks. fleksibelt tidspunkt, har med hund, mye bagasje, etc."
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
                                {submitting ? <ActivityIndicator color={Palette.surface} /> : <Text style={styles.btnPrimaryText}>Publiser forespørsel</Text>}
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

    help: { fontSize: 11, color: Palette.secondary, fontWeight: "600" },
    helpDark: { color: "#cbd5e1" },

    actions: { marginTop: 16 },

    btnOutline: { borderRadius: 999, minHeight: 50, justifyContent: "center", paddingHorizontal: 22, backgroundColor: Palette.accentSoft },
    btnPrimary: { borderRadius: 999, minHeight: 52, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, backgroundColor: Palette.accent },
    btnPrimaryText: { color: Palette.surface, fontWeight: "600", fontSize: 16 },
    btnOutlineText: { fontWeight: "600", fontSize: 16, color: Palette.accent },

});
