import React, { useMemo, useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { Image } from "expo-image";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import Reveal from "@/components/ui/Reveal";
import { Tappable, cardShadow } from "@/components/ui/kit";
import PlacesMap from "@/components/turisme/PlacesMap";
import { openPlace } from "@/components/turisme/PlaceRow";
import { formatNewsDate } from "@/components/news/NewsCard";
import type { PlaceCardData } from "@/lib/queries/lokasjoner";
import BookingSheet from "@/components/booking/BookingSheet";
import { rangeLabel } from "@/lib/booking";
import type { ChatBlock, ChatBooking, ChatEvent, ChatFerry, ChatLokalinfo, ChatNews, ChatPlace } from "@/lib/chat";
import { dateLocale } from "@/lib/i18n";

const photo = (url: string | undefined, w: number, h: number) => (url ? `${url.split("?")[0]}?w=${w}&h=${h}&fit=crop&auto=format&q=70` : undefined);

/** Small label above a group of cards. */
function Label({ children }: { children: string }) {
    return <Text style={styles.label}>{children}</Text>;
}

/* ---------- Places: a map with photo pins, then cards ---------- */

/** A photo-led card: the picture fills it, with the name set over a soft gradient and a glass chip for the category. */
function PlaceCard({ place, width, height }: { place: ChatPlace; width: number; height: number }) {
    const uri = photo(place.imageUrl, Math.round(width * 2), Math.round(height * 2));
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={place.title} onPress={() => openPlace(place)} style={[styles.placeCard, cardShadow, { width, height }]}>
            <View style={styles.placeClip}>
                {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: Palette.accent }]} />}
                <LinearGradient colors={["rgba(11,43,41,0)", "rgba(11,43,41,0.35)", "rgba(11,43,41,0.88)"]} locations={[0.25, 0.6, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
                <View style={styles.placeTop} pointerEvents="none">
                    {place.kategori ? (
                        <BlurView intensity={40} tint="dark" style={styles.chip}>
                            <Text style={styles.chipText} numberOfLines={1}>{place.kategori}</Text>
                        </BlurView>
                    ) : <View />}
                    <BlurView intensity={40} tint="dark" style={styles.arrow}>
                        <Glyph sf="arrow.up.right" material="north-east" size={15} weight="bold" color="#fff" />
                    </BlurView>
                </View>
                <View style={styles.placeBottom} pointerEvents="none">
                    <Text style={styles.placeTitle} numberOfLines={2}>{place.title}</Text>
                    {place.description ? <Text style={styles.placeDesc} numberOfLines={2}>{place.description}</Text> : null}
                </View>
            </View>
        </Tappable>
    );
}

function PlacesBlock({ items }: { items: ChatPlace[] }) {
    const places = useMemo<PlaceCardData[]>(() => items.map((p) => ({ _id: p.id, slug: p.slug, title: p.title, description: p.description, imageUrl: p.imageUrl?.split("?")[0], kategori: p.kategori, latitude: p.latitude, longitude: p.longitude })), [items]);
    const ids = useMemo(() => new Set(places.map((p) => p._id)), [places]);
    const hasMap = places.some((p) => typeof p.latitude === "number" && typeof p.longitude === "number");
    const { width: screen } = useWindowDimensions();
    const full = screen - 40;
    const single = items.length === 1;
    const cardWidth = single ? full : Math.min(300, full * 0.82);
    const cardHeight = single ? 250 : 230;
    return (
        <View style={styles.group}>
            {hasMap ? <Reveal delay={0}><PlacesMap places={places} visibleIds={ids} height={230} /></Reveal> : null}
            <Reveal delay={hasMap ? 120 : 0}>
                {single ? (
                    <View style={{ paddingBottom: 14 }}><PlaceCard place={items[0]} width={cardWidth} height={cardHeight} /></View>
                ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={cardWidth + 12} snapToAlignment="start" contentContainerStyle={styles.hScroll} style={styles.bleed}>
                        {items.map((p) => <PlaceCard key={p.id} place={p} width={cardWidth} height={cardHeight} />)}
                    </ScrollView>
                )}
            </Reveal>
        </View>
    );
}

/* ---------- Events ---------- */

function EventRow({ e, last }: { e: ChatEvent; last: boolean }) {
    const d = new Date(`${e.date}T12:00:00`);
    const month = d.toLocaleDateString(dateLocale(), { month: "short" }).replace(".", "").replace(/^./, (c) => c.toUpperCase());
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={e.title} onPress={() => router.push({ pathname: "/kalender/[id]/[date]", params: { id: e.eventId, date: e.date } })}>
            <View style={styles.row}>
                <View style={styles.dateChip}>
                    <Text style={styles.dateDay}>{d.getDate()}</Text>
                    <Text style={styles.dateMonth}>{month}</Text>
                </View>
                <View style={styles.rowText}>
                    <Text style={styles.cardTitle} numberOfLines={2}>{e.title.trim()}</Text>
                    <Text style={styles.meta} numberOfLines={1}>{e.time}{e.endTime ? `–${e.endTime}` : ""}{e.location ? ` · ${e.location}` : ""}</Text>
                </View>
                <Glyph sf="chevron.right" material="chevron-right" size={13} weight="semibold" color={Palette.secondary} />
            </View>
            {last ? null : <View style={styles.separator} />}
        </Tappable>
    );
}

function EventsBlock({ items }: { items: ChatEvent[] }) {
    return (
        <Reveal><View style={[styles.listCard, cardShadow]}>{items.map((e, i) => <EventRow key={e.id} e={e} last={i === items.length - 1} />)}</View></Reveal>
    );
}

/* ---------- News ---------- */

function NewsRow({ n, last }: { n: ChatNews; last: boolean }) {
    const uri = photo(n.imageUrl, 160, 160);
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={n.title} onPress={() => router.push({ pathname: "/news/[slug]", params: { slug: n.slug } })}>
            <View style={styles.row}>
                {uri ? <Image source={{ uri }} style={styles.thumb} contentFit="cover" transition={150} /> : <View style={[styles.thumb, { backgroundColor: Palette.accentSoft }]} />}
                <View style={styles.rowText}>
                    <Text style={styles.cardTitle} numberOfLines={2}>{n.title}</Text>
                    <Text style={styles.meta} numberOfLines={1}>{[n.kategori, formatNewsDate(n.publishedAt)].filter(Boolean).join(" · ")}</Text>
                </View>
                <Glyph sf="chevron.right" material="chevron-right" size={13} weight="semibold" color={Palette.secondary} />
            </View>
            {last ? null : <View style={[styles.separator, { marginLeft: 82 }]} />}
        </Tappable>
    );
}

function NewsBlock({ items }: { items: ChatNews[] }) {
    return <Reveal><View style={[styles.listCard, cardShadow]}>{items.map((n, i) => <NewsRow key={n.id} n={n} last={i === items.length - 1} />)}</View></Reveal>;
}

/* ---------- Lokalinfo ---------- */

function LokalinfoRow({ l, last }: { l: ChatLokalinfo; last: boolean }) {
    return (
        <View>
            <Tappable accessibilityRole="button" accessibilityLabel={l.title} onPress={() => router.push({ pathname: "/lokalinfo/[slug]", params: { slug: l.slug } })}>
                <View style={styles.row}>
                    <View style={styles.infoIcon}><Glyph sf="info.circle.fill" material="info" size={20} color={Palette.accent} /></View>
                    <View style={styles.rowText}>
                        <Text style={styles.cardTitle} numberOfLines={2}>{l.title}</Text>
                        {l.ingress ? <Text style={styles.meta} numberOfLines={2}>{l.ingress}</Text> : l.kategori ? <Text style={styles.meta}>{l.kategori}</Text> : null}
                    </View>
                    <Glyph sf="chevron.right" material="chevron-right" size={13} weight="semibold" color={Palette.secondary} />
                </View>
            </Tappable>
            {l.contact?.phone ? (
                <Tappable accessibilityRole="button" accessibilityLabel={`Ring ${l.contact.name ?? l.title}`} onPress={() => void Linking.openURL(`tel:${l.contact!.phone!.replace(/\s/g, "")}`)} style={styles.callPill}>
                    <Glyph sf="phone.fill" material="phone" size={13} color={Palette.accent} />
                    <Text style={styles.callText} numberOfLines={1}>{l.contact.name ? `${l.contact.name} · ` : ""}{l.contact.phone}</Text>
                </Tappable>
            ) : null}
            {last ? null : <View style={styles.separator} />}
        </View>
    );
}

function LokalinfoBlock({ items }: { items: ChatLokalinfo[] }) {
    return <Reveal><View style={[styles.listCard, cardShadow]}>{items.map((l, i) => <LokalinfoRow key={l.id} l={l} last={i === items.length - 1} />)}</View></Reveal>;
}

/* ---------- Ferry ---------- */

function FerryCard({ stop }: { stop: ChatFerry }) {
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={`Ferge fra ${stop.stop}`} onPress={() => router.push("/ferga")} style={[styles.listCard, cardShadow, { padding: 14, gap: 10 }]}>
            <View style={styles.ferryHead}>
                <Glyph sf="ferry.fill" material="directions-boat" size={16} color={Palette.accent} />
                <Text style={styles.ferryStop}>{stop.stop}</Text>
            </View>
            {stop.departures.length === 0 ? <Text style={styles.meta}>Ingen kommende avganger akkurat nå.</Text> : stop.departures.slice(0, 3).map((d, i) => (
                <View key={`${d.time}-${i}`} style={[styles.depRow, i > 0 && styles.depDivider]}>
                    <Text style={[styles.depTime, d.cancelled && { textDecorationLine: "line-through", color: Palette.secondary }]} numberOfLines={1} adjustsFontSizeToFit>{d.time}</Text>
                    <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.depTo}>{d.destination}</Text>
                        <Text style={styles.depDay}>{[d.day.charAt(0).toUpperCase() + d.day.slice(1), d.requestStop ? "Stopper ved anrop" : ""].filter(Boolean).join(" · ")}</Text>
                    </View>
                    {d.cancelled ? <Text style={[styles.liveText, { color: "#B3261E" }]}>Innstilt</Text> : d.realtime ? <View style={styles.live}><View style={styles.liveDot} /><Text style={styles.liveText}>Sanntid</Text></View> : <Text style={styles.liveText}>Rutetid</Text>}
                </View>
            ))}
        </Tappable>
    );
}

function FerryBlock({ items }: { items: ChatFerry[] }) {
    return <Reveal><View style={{ gap: 10 }}>{items.map((s) => <FerryCard key={s.id} stop={s} />)}</View></Reveal>;
}

/* ---------- Booking: a card that opens the calendar and the request form ---------- */

function BookingCard({ b }: { b: ChatBooking }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Tappable accessibilityRole="button" accessibilityLabel={`${b.name}, ${b.free ? "ledig" : "opptatt"}. Åpne kalender`} onPress={() => setOpen(true)} style={[styles.listCard, cardShadow, { padding: 14, gap: 12 }]}>
                <View style={styles.row2}>
                    <View style={styles.infoIcon}><Glyph sf="calendar" material="event" size={20} color={Palette.accent} /></View>
                    <View style={styles.rowText}>
                        <Text style={styles.cardTitle}>{b.name}</Text>
                        <Text style={styles.meta}>{rangeLabel(b.from, b.to)}</Text>
                    </View>
                    <View style={[styles.statePill, !b.free && styles.stateBusy]}>
                        <Text style={[styles.stateText, !b.free && { color: "#b3382c" }]}>{b.free ? "Ledig" : "Opptatt"}</Text>
                    </View>
                </View>
                <View style={styles.cta}>
                    <Text style={styles.ctaText}>Se kalender og send forespørsel</Text>
                    <Glyph sf="chevron.right" material="chevron-right" size={13} weight="semibold" color={Palette.accent} />
                </View>
            </Tappable>
            <BookingSheet visible={open} hytte={b.hytte} from={b.from} to={b.to} onClose={() => setOpen(false)} />
        </>
    );
}

function BookingBlock({ items }: { items: ChatBooking[] }) {
    return <Reveal><View style={{ gap: 10 }}>{items.map((b) => <BookingCard key={b.id} b={b} />)}</View></Reveal>;
}

/* ---------- Dispatcher ---------- */

export default function ChatBlocks({ blocks }: { blocks: ChatBlock[] }) {
    return (
        <View style={{ gap: 16 }}>
            {blocks.map((b, i) => {
                switch (b.type) {
                    case "places": return <View key={i} style={{ gap: 8 }}><Label>Steder</Label><PlacesBlock items={b.items} /></View>;
                    case "events": return <View key={i} style={{ gap: 8 }}><Label>Arrangementer</Label><EventsBlock items={b.items} /></View>;
                    case "news": return <View key={i} style={{ gap: 8 }}><Label>Nyheter</Label><NewsBlock items={b.items} /></View>;
                    case "lokalinfo": return <View key={i} style={{ gap: 8 }}><Label>Lokalinfo</Label><LokalinfoBlock items={b.items} /></View>;
                    case "ferry": return <View key={i} style={{ gap: 8 }}><Label>Ferge</Label><FerryBlock items={b.items} /></View>;
                    case "booking": return <View key={i} style={{ gap: 8 }}><Label>Booking</Label><BookingBlock items={b.items} /></View>;
                }
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    label: { fontSize: 15, fontWeight: "600", color: Palette.secondary, marginLeft: 2 },
    group: { gap: 10 },
    bleed: { marginHorizontal: -20 },
    hScroll: { paddingHorizontal: 20, gap: 12, paddingBottom: 14, paddingTop: 2 },
    placeCard: { borderRadius: 26, borderCurve: "continuous", backgroundColor: Palette.deep },
    placeClip: { flex: 1, borderRadius: 26, borderCurve: "continuous", overflow: "hidden", justifyContent: "space-between", padding: 14 },
    placeTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
    chip: { overflow: "hidden", borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, maxWidth: "70%" },
    chipText: { fontSize: 13, fontWeight: "700", color: "#fff" },
    arrow: { overflow: "hidden", width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
    placeBottom: { gap: 4 },
    placeTitle: { fontFamily: "Redaction-Bold", fontSize: 28, lineHeight: 30, letterSpacing: -0.4, color: "#fff" },
    placeDesc: { fontSize: 14, lineHeight: 19, color: "rgba(255,255,255,0.85)" },
    cardTitle: { fontSize: 16, lineHeight: 21, fontWeight: "600", color: Palette.ink },
    meta: { fontSize: 14, lineHeight: 19, color: Palette.secondary },
    listCard: { borderRadius: 22, borderCurve: "continuous", backgroundColor: Palette.surface },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
    rowText: { flex: 1, gap: 2 },
    separator: { height: StyleSheet.hairlineWidth, backgroundColor: Palette.border, marginLeft: 70 },
    dateChip: { width: 46, height: 50, borderRadius: 14, borderCurve: "continuous", backgroundColor: Palette.accentSoft, alignItems: "center", justifyContent: "center" },
    dateDay: { fontSize: 19, lineHeight: 21, fontWeight: "800", color: Palette.accent },
    dateMonth: { fontSize: 11, fontWeight: "700", color: Palette.accent, letterSpacing: 0.3 },
    thumb: { width: 54, height: 54, borderRadius: 14, borderCurve: "continuous" },
    infoIcon: { width: 46, height: 46, borderRadius: 14, borderCurve: "continuous", backgroundColor: Palette.accentSoft, alignItems: "center", justifyContent: "center" },
    callPill: { flexDirection: "row", alignItems: "center", gap: 7, alignSelf: "flex-start", marginLeft: 72, marginBottom: 12, marginTop: -4, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, backgroundColor: Palette.accentSoft },
    callText: { fontSize: 14, fontWeight: "600", color: Palette.accent },
    row2: { flexDirection: "row", alignItems: "center", gap: 12 },
    statePill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: Palette.accentSoft },
    stateBusy: { backgroundColor: "#f6e3e1" },
    stateText: { fontSize: 13, fontWeight: "700", color: Palette.accent },
    cta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border },
    ctaText: { fontSize: 15, fontWeight: "700", color: Palette.accent },
    ferryHead: { flexDirection: "row", alignItems: "center", gap: 8 },
    ferryStop: { fontSize: 15, fontWeight: "700", color: Palette.ink },
    depRow: { flexDirection: "row", alignItems: "center", gap: 14 },
    depDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border, paddingTop: 10 },
    depDay: { fontSize: 13, color: Palette.secondary },
    depTime: { width: 84, fontSize: 22, fontWeight: "700", letterSpacing: -0.4, color: Palette.ink, fontVariant: ["tabular-nums"] },
    depTo: { fontSize: 16, fontWeight: "600", color: Palette.ink },
    live: { flexDirection: "row", alignItems: "center", gap: 5 },
    liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Palette.accent },
    liveText: { fontSize: 12, fontWeight: "600", color: Palette.secondary },
});
