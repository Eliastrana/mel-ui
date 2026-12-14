import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import dayjs from "@/utils/dayjsConfig";
import { fetchAktiviteter } from "@/utils/fetchAktiviteter";
import { expandRecurrences, type ExpandedAktivitet } from "@/utils/expandRecurrences";
import { Palette } from "@/constants/theme";
import { EventsList } from "@/components/calendar/Calendar";
import Reveal from "@/components/ui/Reveal";

/** Today's events, shown right under the greeting. Renders nothing when there are none. */
export default function TodayEvents() {
    const [events, setEvents] = useState<ExpandedAktivitet[] | null>(null);

    useEffect(() => {
        let live = true;
        const start = dayjs().tz("Europe/Oslo").startOf("day");
        const from = start.toISOString();
        const to = start.endOf("day").toISOString();
        fetchAktiviteter(from, to)
            .then((a) => {
                if (!live) return;
                setEvents(expandRecurrences(a, from, to).sort((x, y) => x.occurrenceDate.getTime() - y.occurrenceDate.getTime()));
            })
            .catch(() => live && setEvents([]));
        return () => { live = false; };
    }, []);

    // Invisible unless something is on today: no heading while loading, none when the day is empty.
    if (!events || events.length === 0) return null;

    return (
        <Reveal delay={120} style={{ gap: 10 }}>
            <Text style={styles.title} accessibilityRole="header">I dag</Text>
            <EventsList events={events} />
        </Reveal>
    );
}

const styles = StyleSheet.create({
    title: { fontSize: 18, fontWeight: "700", color: Palette.ink },
});
