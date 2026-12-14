import ForwardArrow from "@/components/ui/ForwardArrow";
import { Palette } from "@/constants/theme";
import React from "react";
import { ActionSheetIOS, Alert, Linking, Platform, StyleSheet, Text, View } from "react-native";
import type { CarpoolNeed } from "@/lib/carpoolNeeds";
import type { PublicUser } from "@/lib/publicUsers";
import { Button, Tappable, cardShadow } from "@/components/ui/kit";
import Glyph from "@/components/ui/Glyph";
import { Avatar, Pill, formatWhen } from "./carpoolShared";

type Props = {
    need: CarpoolNeed;
    currentUserId: string | null;
    publicUsers: Map<string, PublicUser>;
    onDelete: () => void;
};

export default function CarpoolNeedCard({ need, currentUserId, publicUsers, onDelete }: Props) {
    const owner = publicUsers.get(need.ownerId);
    const name = owner?.displayName ?? need.ownerName ?? "Ukjent";
    const photo = owner?.photoURL ?? need.ownerPhotoUrl ?? null;
    const isOwner = currentUserId === need.ownerId;

    const openMenu = () => {
        if (Platform.OS === "ios") {
            ActionSheetIOS.showActionSheetWithOptions(
                { title: `${need.from} til ${need.to}`, options: ["Slett forespørsel", "Avbryt"], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
                (i) => { if (i === 0) onDelete(); },
            );
        } else {
            Alert.alert("Forespørsel", undefined, [{ text: "Slett", style: "destructive", onPress: onDelete }, { text: "Avbryt", style: "cancel" }]);
        }
    };

    return (
        <View style={[styles.card, cardShadow]}>
            <View style={styles.tags}>
                <Pill tone="amber">Trenger skyss</Pill>
                <Pill tone="gray">{formatWhen(need.date, need.time)}</Pill>
            </View>

            <View style={styles.route}>
                <Text style={[styles.place, { flex: 1 }]} numberOfLines={1}>{need.from}</Text>
                <ForwardArrow size={18} color={Palette.warm} />
                <Text style={[styles.place, { flex: 1, textAlign: "right" }]} numberOfLines={1}>{need.to}</Text>
            </View>

            <Text style={styles.meta}>{need.seatsNeeded} {need.seatsNeeded === 1 ? "person" : "personer"}</Text>
            {need.note ? <Text style={styles.note}>{need.note}</Text> : null}

            <View style={styles.person}>
                <Avatar name={name} photo={photo} size={40} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.meta}>Spør etter skyss</Text>
                    <Text style={styles.name} numberOfLines={1}>{name}</Text>
                </View>
                {isOwner ? (
                    <Tappable accessibilityRole="button" accessibilityLabel="Flere valg" onPress={openMenu} hitSlop={10} style={styles.more}>
                        <Glyph sf="ellipsis" material="more-horiz" size={20} color={Palette.accent} />
                    </Tappable>
                ) : null}
            </View>

            {need.phoneNumber && !isOwner ? (
                <Button variant="soft" label={`Ring ${need.phoneNumber}`} onPress={() => void Linking.openURL(`tel:${need.phoneNumber}`).catch(() => {})} icon={<Glyph sf="phone.fill" material="phone" size={16} color={Palette.accent} />} />
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: { marginHorizontal: 20, marginTop: 14, borderRadius: 24, borderCurve: "continuous", padding: 16, gap: 12, backgroundColor: Palette.surface },
    tags: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    route: { flexDirection: "row", alignItems: "center", gap: 12 },
    place: { fontSize: 20, fontWeight: "800", letterSpacing: -0.4, color: Palette.ink },
    meta: { fontSize: 13, color: Palette.secondary },
    note: { fontSize: 15, lineHeight: 21, color: Palette.ink },
    person: { flexDirection: "row", alignItems: "center", gap: 12 },
    name: { fontSize: 16, fontWeight: "600", color: Palette.ink },
    more: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: Palette.accentSoft },
});
