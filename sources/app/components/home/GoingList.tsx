import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import dayjs from "@/utils/dayjsConfig";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import { Tappable, cardShadow } from "@/components/ui/kit";
import { untilLabel } from "@/components/calendar/Calendar";
import { countAttendees } from "@/lib/attendees";
import { occurrenceIdOf } from "@/lib/myEvents";
import { dateLocale } from "@/lib/i18n";
import type { ExpandedAktivitet } from "@/utils/expandRecurrences";

const TZ = "Europe/Oslo";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The events you have signed up for: when each starts, how long until, and how many are signed up (you included). */
export default function GoingList({ events }: { events: ExpandedAktivitet[] }) {
    const [others, setOthers] = useState<Record<string, number>>({});

    useEffect(() => {
        let live = true;
        // Everyone signed up, you included.
        Promise.all(events.map(async (e) => [occurrenceIdOf(e), await countAttendees(occurrenceIdOf(e)).catch(() => 1)] as const))
            .then((rows) => { if (live) setOthers(Object.fromEntries(rows)); });
        return () => { live = false; };
    }, [events]);

    const open = (e: ExpandedAktivitet) =>
        router.push({ pathname: "/kalender/[id]/[date]", params: { id: String(e._id).replace(/^drafts\./, ""), date: dayjs(e.occurrenceDate).tz(TZ).format("YYYY-MM-DD") } });

    if (events.length === 0) return <Text style={styles.empty}>Du er ikke påmeldt noen kommende arrangementer.</Text>;
    return (
        <View style={{ gap: 12 }}>
            {events.map((e) => {
                const n = others[occurrenceIdOf(e)];
                const start = dayjs(e.occurrenceDate).tz(TZ);
                return (
                    <Tappable key={occurrenceIdOf(e)} accessibilityRole="button" accessibilityLabel={e.title} onPress={() => open(e)} style={[styles.card, cardShadow]}>
                        {e.imageUrl ? <Image source={{ uri: e.imageUrl }} style={styles.thumb} contentFit="cover" /> : <View style={[styles.thumb, { backgroundColor: Palette.accentSoft }]} />}
                        <View style={{ flex: 1, gap: 3 }}>
                            <Text style={styles.name} numberOfLines={2}>{e.title}</Text>
                            <Text style={styles.when}>{cap(start.locale(dateLocale() === "en-GB" ? "en-gb" : "nb").format("dddd D. MMM"))} · {start.format("HH:mm")}</Text>
                            <View style={styles.pills}>
                                <View style={styles.until}><Text style={styles.untilText}>{untilLabel(e)}</Text></View>
                                {n !== undefined ? (
                                    <View style={styles.others} accessible accessibilityLabel={`${n} påmeldt`}>
                                        <Glyph sf="person.2.fill" material="group" size={13} color={Palette.secondary} />
                                        <Text style={styles.othersText}>{String(n)}</Text>
                                    </View>
                                ) : null}
                            </View>
                        </View>
                    </Tappable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    empty: { fontSize: 16, color: Palette.secondary, textAlign: "center", paddingVertical: 20 },
    card: { flexDirection: "row", gap: 14, padding: 12, borderRadius: 24, borderCurve: "continuous", backgroundColor: Palette.surface, alignItems: "center" },
    thumb: { width: 76, height: 76, borderRadius: 16, borderCurve: "continuous" },
    name: { fontSize: 18, fontWeight: "700", letterSpacing: -0.3, color: Palette.ink },
    when: { fontSize: 14, color: Palette.secondary },
    pills: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 4 },
    until: { paddingHorizontal: 10, height: 26, borderRadius: 13, backgroundColor: Palette.accentSoft, justifyContent: "center" },
    untilText: { fontSize: 13, fontWeight: "700", color: Palette.accent },
    others: { flexDirection: "row", alignItems: "center", gap: 5 },
    othersText: { fontSize: 14, fontWeight: "600", color: Palette.secondary },
});
