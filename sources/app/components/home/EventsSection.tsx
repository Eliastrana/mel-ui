import React, { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Palette } from "@/constants/theme";
import Calendar, { EventsList } from "@/components/calendar/Calendar";
import Reveal from "@/components/ui/Reveal";
import { Tappable } from "@/components/ui/kit";
import Segmented from "@/components/ui/Segmented";
import GoingList from "@/components/home/GoingList";
import { useMyEvents } from "@/lib/myEvents";
import { cachedUpcomingOneOff, fetchUpcomingOneOff } from "@/lib/upcomingEvents";
import type { ExpandedAktivitet } from "@/utils/expandRecurrences";

const SHOWN = 5;
type View_ = "list" | "calendar" | "going";

/** Upcoming events as a list or the calendar, with a switch between the two. It always opens on the list. The list has "Se alle" to the full overview. */
export default function EventsSection() {
    const [view, setView] = useState<View_>("list");
    const [events, setEvents] = useState<ExpandedAktivitet[] | null>(null);
    const { going, events: mine } = useMyEvents();

    // Fetched again every time the home page comes back into view, so an event that was just approved shows up.
    useFocusEffect(useCallback(() => {
        let live = true;
        // The copy on the phone shows at once; the fetch below then adds whatever is new or changed.
        cachedUpcomingOneOff().then((c) => { if (live && c) setEvents((cur) => cur ?? c); }).catch(() => {});
        fetchUpcomingOneOff().then((e) => live && setEvents(e)).catch(() => live && setEvents((cur) => cur ?? []));
        return () => { live = false; };
    }, []));

    const choose = (next: View_) => {
        if (next === view) return;
        setView(next);
    };
    // Without upcoming one-off events the list is empty, so the calendar is what there is to show.
    const hasGoing = mine.length > 0;
    const shown: View_ = view === "going" && !hasGoing ? "list" : events && events.length === 0 && view === "list" ? "calendar" : view;

    return (
        <Reveal delay={240} style={{ gap: 12 }}>
            <View style={styles.header}>
                <Text style={styles.title} accessibilityRole="header">Arrangementer</Text>
                <View style={styles.right}>
                    {shown === "list" && events?.length ? (
                        <Tappable accessibilityRole="button" hitSlop={10} onPress={() => router.push("/arrangementer")}>
                            <Text style={styles.action}>Se alle</Text>
                        </Tappable>
                    ) : null}
                </View>
            </View>

            {events && (events.length || hasGoing) ? (
                <Segmented
                    options={hasGoing ? ["Kommende", `Påmeldt (${mine.length})`, "Kalender"] : ["Kommende", "Kalender"]}
                    selectedIndex={shown === "list" ? 0 : shown === "going" ? 1 : hasGoing ? 2 : 1}
                    onChange={(i) => choose(i === 0 ? "list" : hasGoing ? (i === 1 ? "going" : "calendar") : "calendar")}
                    label="Visning"
                />
            ) : null}

            {events === null ? null : shown === "calendar" ? <Calendar /> : shown === "going" ? <GoingList events={mine} /> : <EventsList events={events.slice(0, SHOWN)} showDate going={going} />}
        </Reveal>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
    title: { fontSize: 18, fontWeight: "700", color: Palette.ink },
    right: { flexDirection: "row", alignItems: "center", gap: 14 },
    action: { fontSize: 15, fontWeight: "600", color: Palette.accent },
});
