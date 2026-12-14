import { ymd } from "./carpoolShared";
import { Palette } from "@/constants/theme";
// CarpoolCreateModal.tsx
import React, { useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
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

import * as ImagePicker from "expo-image-picker";
import { Picker } from "@react-native-picker/picker";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";

import { CARPOOL_PLACES, type CarpoolPlace, createCarpoolTripsForDates } from "@/lib/carpool";
import { dateLocale } from "@/lib/i18n";

type DateMode = "single" | "week";

function pad2(n: number) {
    return String(n).padStart(2, "0");
}
function toHHMM(d: Date) {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export default function CarpoolCreateModal({
                                               visible,
                                               onClose,
                                           }: {
    visible: boolean;
    onClose: () => void;
}) {
    const isDark = false;

    const [from, setFrom] = useState<CarpoolPlace | "">("");
    const [to, setTo] = useState<CarpoolPlace | "">("");

    const [dateMode, setDateMode] = useState<DateMode>("single");

    // Date
    const [dateObj, setDateObj] = useState<Date>(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [date, setDate] = useState(() => ymd(new Date())); // YYYY-MM-DD, defaults to today

    const [selectedDates, setSelectedDates] = useState<string[]>([]);

    // Times
    const [departObj, setDepartObj] = useState<Date>(new Date());
    const [arriveObj, setArriveObj] = useState<Date>(new Date());
    const [showDepartPicker, setShowDepartPicker] = useState(false);
    const [showArrivePicker, setShowArrivePicker] = useState(false);

    const [time, setTime] = useState(""); // HH:MM
    const [arrivalTime, setArrivalTime] = useState(""); // HH:MM

    const [seats, setSeats] = useState("3");
    const [note, setNote] = useState("");

    const [coverImageUri, setCoverImageUri] = useState<string | null>(null);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const arrivalOptions = useMemo(() => CARPOOL_PLACES.filter((p) => p !== from), [from]);

    const upcomingWeekDays = useMemo(() => {
        const days: { value: string; label: string }[] = [];
        const today = new Date();
        for (let i = 0; i < 7; i++) {
            const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
            const value = ymd(d);
            const label = d.toLocaleDateString(dateLocale(), { weekday: "short", day: "2-digit", month: "2-digit" });
            days.push({ value, label });
        }
        return days;
    }, []);

    function reset() {
        const now = new Date();
        now.setSeconds(0);
        now.setMilliseconds(0);

        setFrom("");
        setTo("");
        setDateMode("single");

        setDateObj(now);
        setShowDatePicker(false);
        setDate(ymd(now));

        setSelectedDates([]);

        setDepartObj(now);
        setShowDepartPicker(false);
        setTime("");

        setArriveObj(now);
        setShowArrivePicker(false);
        setArrivalTime("");

        setSeats("3");
        setNote("");
        setCoverImageUri(null);
        setSubmitting(false);
        setError(null);
    }

    function handleClose() {
        if (submitting) return;
        reset();
        onClose();
    }

    function toggleSelectedDate(value: string) {
        setSelectedDates((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
    }

    function onChangeDate(e: DateTimePickerEvent, selected?: Date) {
        if (Platform.OS !== "ios") setShowDatePicker(false);
        if (e.type === "dismissed") return;

        const d = selected ?? dateObj;
        setDateObj(d);
        setDate(ymd(d));
    }

    function onChangeDepart(e: DateTimePickerEvent, selected?: Date) {
        if (Platform.OS !== "ios") setShowDepartPicker(false);
        if (e.type === "dismissed") return;

        const picked = selected ?? departObj;
        const base = new Date(dateObj);
        base.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
        setDepartObj(base);
        setTime(toHHMM(base));
    }

    function onChangeArrive(e: DateTimePickerEvent, selected?: Date) {
        if (Platform.OS !== "ios") setShowArrivePicker(false);
        if (e.type === "dismissed") return;

        const picked = selected ?? arriveObj;
        const base = new Date(dateObj);
        base.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
        setArriveObj(base);
        setArrivalTime(toHHMM(base));
    }

    async function pickCoverImage() {
        setError(null);
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
            Alert.alert("Tillatelse", "Du må gi tilgang til bilder for å velge coverbilde.");
            return;
        }

        const res = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsMultipleSelection: false,
            quality: 0.85,
        });

        if (res.canceled) return;
        const uri = res.assets?.[0]?.uri;
        if (uri) setCoverImageUri(uri);
    }

    async function handleSubmit() {
        setError(null);

        if (!from || !to) return setError("Velg både avreisested og destinasjon.");
        if (from === to) return setError("Avreisested og destinasjon kan ikke være det samme.");

        if (dateMode === "single") {
            if (!date) return setError("Velg dato for turen.");
        } else {
            if (selectedDates.length === 0) return setError("Velg minst én dag i kommende uke.");
        }

        if (!time) return setError("Velg tidspunkt for avreise.");
        if (!arrivalTime) return setError("Velg tidspunkt for ankomst.");
        if (!coverImageUri) return setError("Velg et coverbilde.");

        const seatsNum = Number(seats);
        if (!Number.isFinite(seatsNum) || seatsNum < 1) return setError("Antall plasser må være minst 1.");

        try {
            setSubmitting(true);

            const dates = dateMode === "single" ? [date] : [...selectedDates].sort((a, b) => (a > b ? 1 : -1));

            await createCarpoolTripsForDates({
                from: from as CarpoolPlace,
                to: to as CarpoolPlace,
                dates,
                time,
                arrivalTime,
                seats: seatsNum,
                note,
                coverImageUri,
            });

            reset();
            onClose();
        } catch (e: any) {
            console.error(e);
            setError(e?.message ?? "Kunne ikke opprette tur. Prøv igjen.");
        } finally {
            setSubmitting(false);
        }
    }

    const dateLabel = useMemo(() => {
        if (!date) return "Velg dato";
        return dateObj.toLocaleDateString(dateLocale(), { day: "2-digit", month: "2-digit", year: "numeric" });
    }, [date, dateObj]);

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
                            <Text style={[styles.title, isDark && styles.titleDark]}>Ny samkjøring</Text>
                            <Text style={[styles.subtitle, isDark && styles.subtitleDark]}>
                                Del en tur du skal kjøre, så kan andre henge seg på.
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

                        <Text style={[styles.label, isDark && styles.labelDark]}>Når skal du kjøre?</Text>
                        <View style={[styles.modeRow, isDark && styles.modeRowDark]}>
                            <Pressable
                                onPress={() => setDateMode("single")}
                                style={[styles.modeBtn, dateMode === "single" && styles.modeBtnActive]}
                            >
                                <Text style={[styles.modeText, dateMode === "single" && styles.modeTextActive]}>Kun én dag</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => setDateMode("week")}
                                style={[styles.modeBtn, dateMode === "week" && styles.modeBtnActive]}
                            >
                                <Text style={[styles.modeText, dateMode === "week" && styles.modeTextActive]}>Flere dager</Text>
                            </Pressable>
                        </View>

                        {dateMode === "single" ? (
                            <>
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
                            </>
                        ) : (
                            <View style={[styles.weekBox, isDark && styles.weekBoxDark]}>
                                <View style={styles.weekActions}>
                                    <Text style={[styles.weekTitle, isDark && styles.weekTitleDark]}>Velg dager i kommende uke</Text>

                                    <View style={{ flexDirection: "row", gap: 10 }}>
                                        <Pressable onPress={() => setSelectedDates(upcomingWeekDays.map((d) => d.value))}>
                                            <Text style={styles.link}>Hele uka</Text>
                                        </Pressable>
                                        <Pressable onPress={() => setSelectedDates([])}>
                                            <Text style={styles.link}>Nullstill</Text>
                                        </Pressable>
                                    </View>
                                </View>

                                <View style={{ gap: 8 }}>
                                    {upcomingWeekDays.map((d) => {
                                        const checked = selectedDates.includes(d.value);
                                        return (
                                            <Pressable
                                                key={d.value}
                                                onPress={() => toggleSelectedDate(d.value)}
                                                style={[
                                                    styles.dayRow,
                                                    checked && styles.dayRowChecked,
                                                    isDark && styles.dayRowDark,
                                                    checked && isDark && styles.dayRowCheckedDark,
                                                ]}
                                            >
                                                <Text style={[styles.dayText, isDark && styles.dayTextDark]}>{d.label}</Text>
                                                <Text style={[styles.checkbox, checked && styles.checkboxChecked]}>{checked ? "✓" : ""}</Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>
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

                        <Text style={[styles.label, isDark && styles.labelDark]}>Coverbilde</Text>
                        <Pressable
                            onPress={pickCoverImage}
                            style={({ pressed }) => [styles.uploadBox, isDark && styles.uploadBoxDark, pressed && { opacity: 0.85 }]}
                        >
                            <Text style={[styles.uploadTitle, isDark && styles.uploadTitleDark]}>
                                {coverImageUri ? "Bytt bilde" : "Klikk for å velge et bilde"}
                            </Text>
                            <Text style={[styles.uploadHint, isDark && styles.uploadHintDark]}>PNG/JPG – brukes som cover for turen.</Text>
                        </Pressable>

                        {coverImageUri && (
                            <View style={styles.previewWrap}>
                                <Image source={{ uri: coverImageUri }} style={styles.previewImg} />
                                <Pressable onPress={() => setCoverImageUri(null)} style={styles.removeImgBtn}>
                                    <Text style={styles.removeImgText}>Fjern bilde</Text>
                                </Pressable>
                            </View>
                        )}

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
                                style={({ pressed }) => [styles.btnPrimary, pressed && { opacity: 0.85 }, submitting && { opacity: 0.6 }]}
                            >
                                {submitting ? <ActivityIndicator color={Palette.surface} /> : <Text style={styles.btnPrimaryText}>Publiser tur(er)</Text>}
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

    modeRow: { flexDirection: "row", backgroundColor: Palette.inset, borderRadius: 999, padding: 4, gap: 6 },
    modeRowDark: { backgroundColor: "#1f2937" },
    modeBtn: { flex: 1, borderRadius: 999, minHeight: 36, justifyContent: "center", alignItems: "center" },
    modeBtnActive: { backgroundColor: Palette.surface, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
    modeText: { fontWeight: "600", color: Palette.secondary, fontSize: 14 },
    modeTextActive: { color: Palette.ink },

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

    weekBox: { borderWidth: 1, borderColor: Palette.border, backgroundColor: Palette.background, borderRadius: 14, padding: 12, gap: 10 },
    weekBoxDark: { borderColor: Palette.ink, backgroundColor: "rgba(15,23,42,0.6)" },
    weekActions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
    weekTitle: { fontWeight: "700", color: Palette.ink, fontSize: 12 },
    weekTitleDark: { color: Palette.surface },
    link: { color: Palette.accent, fontWeight: "700", fontSize: 12 },

    dayRow: {
        borderWidth: 1,
        borderColor: Palette.border,
        backgroundColor: Palette.surface,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    dayRowDark: { borderColor: Palette.ink, backgroundColor: "#0b0f1a" },
    dayRowChecked: { borderColor: Palette.accent, backgroundColor: Palette.accentSoft },
    dayRowCheckedDark: { borderColor: "#60a5fa", backgroundColor: "rgba(30,58,138,0.25)" },
    dayText: { fontWeight: "800", color: Palette.ink },
    dayTextDark: { color: Palette.surface },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: "#cbd5e1",
        alignItems: "center",
        justifyContent: "center",
        color: Palette.accent,
        fontWeight: "700",
    },
    checkboxChecked: { borderColor: Palette.accent },

    uploadBox: {
        borderWidth: 1.5,
        borderStyle: "dashed",
        borderColor: Palette.border,
        borderRadius: 16,
        padding: 14,
        backgroundColor: Palette.background,
        gap: 6,
        alignItems: "center",
    },
    uploadBoxDark: { borderColor: Palette.ink, backgroundColor: "#0b0f1a" },
    uploadTitle: { fontWeight: "700", color: Palette.ink },
    uploadTitleDark: { color: Palette.surface },
    uploadHint: { fontSize: 12, color: Palette.secondary, fontWeight: "600" },
    uploadHintDark: { color: "#cbd5e1" },

    previewWrap: { marginTop: 8, gap: 10 },
    previewImg: { height: 160, borderRadius: 14, width: "100%" },
    removeImgBtn: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: "#dc2626" },
    removeImgText: { color: Palette.surface, fontWeight: "700", fontSize: 12 },

    actions: { marginTop: 16 },

    btnOutline: { borderRadius: 999, minHeight: 50, justifyContent: "center", paddingHorizontal: 22, backgroundColor: Palette.accentSoft },
    btnOutlineText: { fontWeight: "600", fontSize: 16, color: Palette.accent },

    btnPrimary: { borderRadius: 999, minHeight: 52, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, backgroundColor: Palette.accent },
    btnPrimaryText: { color: Palette.surface, fontWeight: "600", fontSize: 16 },
});
