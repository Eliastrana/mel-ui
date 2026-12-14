import ForwardArrow from "@/components/ui/ForwardArrow";
import { Palette } from "@/constants/theme";
import React from "react";
import { ActionSheetIOS, Alert, ImageBackground, Platform, StyleSheet, Text, View } from "react-native";
import type { CarpoolTrip } from "@/lib/carpool";
import type { PublicUser } from "@/lib/publicUsers";
import { Button, Tappable, cardShadow } from "@/components/ui/kit";
import Glyph from "@/components/ui/Glyph";
import { Avatar, Pill, formatWhen } from "./carpoolShared";

type Props = {
    trip: CarpoolTrip;
    currentUserId: string | null;
    publicUsers: Map<string, PublicUser>;
    joining?: boolean;
    onJoin: () => void;
    onLeave: () => void;
    onEdit: () => void;
    onDelete: () => void;
};

export default function CarpoolTripCard({ trip, currentUserId, publicUsers, joining = false, onJoin, onLeave, onEdit, onDelete }: Props) {
    const owner = publicUsers.get(trip.ownerId);
    const driverName = owner?.displayName ?? trip.ownerName ?? "Ukjent";
    const driverPhoto = owner?.photoURL ?? trip.ownerPhotoUrl ?? null;

    const isOwner = currentUserId === trip.ownerId;
    const isJoined = currentUserId != null && trip.joinedUserIds.includes(currentUserId);
    const passengers = trip.joinedUserIds.filter((uid) => uid !== trip.ownerId);
    const seatsLeft = Math.max(trip.seats - trip.joinedUserIds.length, 0);
    const isFull = seatsLeft <= 0;
    const canJoin = !isOwner && !isJoined && !isFull && currentUserId != null;
    const arrival = trip.arrivalTime && trip.arrivalTime.length >= 4 ? trip.arrivalTime : null;
    const seatsTone = isFull ? "gray" : seatsLeft === 1 ? "red" : seatsLeft === 2 ? "amber" : "green";

    // Native action sheet on iOS, alert elsewhere.
    const openMenu = () => {
        if (Platform.OS === "ios") {
            ActionSheetIOS.showActionSheetWithOptions(
                { title: `${trip.from} til ${trip.to}`, options: ["Rediger", "Slett tur", "Avbryt"], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
                (i) => { if (i === 0) onEdit(); if (i === 1) onDelete(); },
            );
        } else {
            Alert.alert("Tur", undefined, [{ text: "Rediger", onPress: onEdit }, { text: "Slett", style: "destructive", onPress: onDelete }, { text: "Avbryt", style: "cancel" }]);
        }
    };

    return (
        <View style={[styles.card, cardShadow]}>
            {trip.coverImageUrl ? (
                <ImageBackground source={{ uri: trip.coverImageUrl }} style={styles.cover}>
                    <View style={styles.coverTop}>
                        <Pill tone="neutral">{formatWhen(trip.date, trip.time)}</Pill>
                        <Pill tone={seatsTone}>{isFull ? "Fullt" : `${seatsLeft} ${seatsLeft === 1 ? "plass" : "plasser"} igjen`}</Pill>
                    </View>
                </ImageBackground>
            ) : null}

            <View style={styles.body}>
                {!trip.coverImageUrl ? (
                    <View style={styles.coverTop}>
                        <Pill tone="gray">{formatWhen(trip.date, trip.time)}</Pill>
                        <Pill tone={seatsTone}>{isFull ? "Fullt" : `${seatsLeft} ${seatsLeft === 1 ? "plass" : "plasser"} igjen`}</Pill>
                    </View>
                ) : null}

                <View style={styles.route}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.place} numberOfLines={1}>{trip.from}</Text>
                        <Text style={styles.meta}>Avreise {trip.time}</Text>
                    </View>
                    <ForwardArrow size={18} color={Palette.accent} />
                    <View style={{ flex: 1, alignItems: "flex-end" }}>
                        <Text style={styles.place} numberOfLines={1}>{trip.to}</Text>
                        <Text style={styles.meta}>{arrival ? `Ankomst ${arrival}` : "Ankomst ukjent"}</Text>
                    </View>
                </View>

                {trip.note ? <Text style={styles.note} numberOfLines={3}>{trip.note}</Text> : null}

                <View style={styles.people}>
                    <Avatar name={driverName} photo={driverPhoto} size={40} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.meta}>Sjåfør</Text>
                        <Text style={styles.driver} numberOfLines={1}>{driverName}</Text>
                    </View>
                    {passengers.length > 0 ? (
                        <View style={styles.stack}>
                            {passengers.slice(0, 4).map((uid, i) => {
                                const pu = publicUsers.get(uid);
                                return <View key={uid} style={[styles.stackItem, { marginLeft: i === 0 ? 0 : -10 }]}><Avatar name={pu?.displayName ?? "Ukjent"} photo={pu?.photoURL} size={30} /></View>;
                            })}
                            {passengers.length > 4 ? <Text style={styles.more}>+{passengers.length - 4}</Text> : null}
                        </View>
                    ) : null}
                </View>

                {isOwner ? (
                    <View style={styles.ownerRow}>
                        <Text style={styles.meta}>Din tur · {trip.joinedUserIds.length}/{trip.seats} plasser</Text>
                        <Tappable accessibilityRole="button" accessibilityLabel="Flere valg" onPress={openMenu} hitSlop={10} style={styles.more2}>
                            <Glyph sf="ellipsis" material="more-horiz" size={20} color={Palette.accent} />
                        </Tappable>
                    </View>
                ) : currentUserId == null ? (
                    <Text style={styles.meta}>Logg inn for å bli med</Text>
                ) : isJoined ? (
                    <Button variant="soft" label={joining ? "Oppdaterer…" : "Du er med – fjern meg"} onPress={() => { if (!joining) onLeave(); }} />
                ) : (
                    <Button label={isFull ? "Fullt" : joining ? "Oppdaterer…" : "Bli med på tur"} onPress={() => { if (canJoin && !joining) onJoin(); }} style={!canJoin || joining ? { opacity: 0.5 } : undefined} />
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { marginHorizontal: 20, marginTop: 14, borderRadius: 24, borderCurve: "continuous", overflow: "hidden", backgroundColor: Palette.surface },
    cover: { height: 130, justifyContent: "flex-start" },
    coverTop: { flexDirection: "row", justifyContent: "space-between", padding: 12 },
    body: { padding: 16, gap: 14 },
    route: { flexDirection: "row", alignItems: "center", gap: 12 },
    place: { fontSize: 20, fontWeight: "800", letterSpacing: -0.4, color: Palette.ink },
    meta: { fontSize: 13, color: Palette.secondary, marginTop: 1 },
    note: { fontSize: 15, lineHeight: 21, color: Palette.ink },
    people: { flexDirection: "row", alignItems: "center", gap: 12 },
    driver: { fontSize: 16, fontWeight: "600", color: Palette.ink },
    stack: { flexDirection: "row", alignItems: "center" },
    stackItem: { borderWidth: 2, borderColor: Palette.surface, borderRadius: 17 },
    more: { marginLeft: 6, fontSize: 13, fontWeight: "700", color: Palette.secondary },
    ownerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    more2: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: Palette.accentSoft },
});
