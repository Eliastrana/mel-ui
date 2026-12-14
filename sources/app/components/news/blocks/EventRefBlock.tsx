import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import dayjs from "@/utils/dayjsConfig";
import { expandRecurrences } from "@/utils/expandRecurrences";
import { Palette } from "@/constants/theme";
import { Tappable } from "@/components/ui/kit";
import { countAttendees } from "@/lib/attendees";
import Glyph from "@/components/ui/Glyph";

const TZ = "Europe/Oslo";

/** The occurrence to show: the next one that has not ended, else the last one (an event that is over). */
function pickOccurrence(event: any) {
    const now = Date.now();
    const all = expandRecurrences([event], new Date(now - 400 * 864e5).toISOString(), new Date(now + 800 * 864e5).toISOString());
    return all.find((o) => o.occurrenceDate.getTime() + 3 * 36e5 >= now) ?? all[all.length - 1] ?? null;
}

/** An arrangement inside an article: a card that opens the arrangement page. */
export default function EventRefBlock({ value }: { value: any }) {
    const event = value?.event;
    const occ = useMemo(() => (event?._id ? pickOccurrence(event) : null), [event]);
    const [going, setGoing] = useState(0);
    const occurrenceId = event?._id && occ ? `${String(event._id).replace(/^drafts\./, "")}_${dayjs(occ.occurrenceDate).tz(TZ).format("YYYY-MM-DD")}` : null;
    useEffect(() => {
        if (!occurrenceId) return;
        let live = true;
        countAttendees(occurrenceId).then((n) => live && setGoing(n)).catch(() => {});
        return () => { live = false; };
    }, [occurrenceId]);
    if (!event || !occ) return null;

    const start = dayjs(occ.occurrenceDate).tz(TZ);
    const end = event.endTime ? dayjs(event.endTime).tz(TZ) : null;
    const id = String(event._id).replace(/^drafts\./, "");
    const day = start.format("YYYY-MM-DD");
    const dateText = start.format("dddd D. MMMM").replace(/^./, (c) => c.toUpperCase());
    const timeText = `${start.format("HH:mm")}${end ? ` – ${end.format("HH:mm")}` : ""}`;

    return (
        <Tappable accessibilityRole="button" accessibilityLabel={`Arrangement: ${event.title}`} onPress={() => router.push({ pathname: "/kalender/[id]/[date]", params: { id, date: day } })} style={styles.card}>
            <View style={styles.top}>
                <Text style={styles.label}>Arrangement</Text>
                <Glyph sf="chevron.right" material="chevron-right" size={16} color={Palette.accent} weight="semibold" />
            </View>
            <Text style={styles.title} numberOfLines={3}>{event.title}</Text>
            <View style={styles.info}>
                <Row sf="calendar" material="event" text={dateText} strong />
                <Row sf="clock" material="schedule" text={timeText} strong />
                {event.location ? <Row sf="mappin.and.ellipse" material="place" text={event.location} /> : null}
                {going > 0 ? <Row sf="person.2.fill" material="group" text={`${going} påmeldt${going === 1 ? "" : "e"}`} /> : null}
            </View>
        </Tappable>
    );
}

function Row({ sf, material, text, strong }: { sf: string; material: string; text: string; strong?: boolean }) {
    return (
        <View style={styles.row}>
            <Glyph sf={sf as any} material={material as any} size={17} color={Palette.accent} />
            <Text style={[styles.rowText, strong && styles.rowStrong]} numberOfLines={1}>{text}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: Palette.accentSoft, borderRadius: 26, padding: 16, gap: 14, marginVertical: 16 },
    top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    label: { fontSize: 15, fontWeight: "700", color: Palette.accent, letterSpacing: 0.2 },
    title: { fontFamily: "Redaction-Bold", fontSize: 30, lineHeight: 34, color: Palette.ink, letterSpacing: -0.3 },
    info: { backgroundColor: "rgba(255,255,255,0.55)", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
    row: { flexDirection: "row", alignItems: "center", gap: 12 },
    rowText: { flex: 1, fontSize: 16, color: Palette.ink },
    rowStrong: { fontSize: 18, fontWeight: "700", color: Palette.ink },
});
