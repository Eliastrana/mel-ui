import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { collection, getDocs, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebaseClient";
import { Palette } from "@/constants/theme";
import dayjs from "@/utils/dayjsConfig";
import { Tappable } from "@/components/ui/kit";
import { useAuth } from "@/components/auth/AuthProvider";

type Person = { id: string; displayName: string; photoURL: string | null };

const names = (p: Person[]) => {
    const n = p.map((x) => x.displayName.trim().split(/\s+/)[0] || "noen");
    return n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} og ${n[n.length - 1]}`;
};

/** Who has birthday today (the same list as on the website). Nothing is shown on other days. */
export default function BirthdayToday({ onMine, onReplay }: { onMine?: () => void; onReplay?: () => void }) {
    const { user } = useAuth();
    const [people, setPeople] = useState<Person[]>([]);
    const mine = !!user && people.some((p) => p.id === user.uid);
    useEffect(() => { if (mine) onMine?.(); }, [mine]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const md = dayjs().tz("Europe/Oslo").format("MM-DD");
        const base = collection(db, "birthdays");
        const toPerson = (d: any): Person & { birthday?: string | null } => {
            const v = d.data();
            return { id: d.id, displayName: v.displayName ?? "Ukjent", photoURL: v.photoURL ?? null, birthday: v.birthday ?? null };
        };
        return onSnapshot(query(base, where("birthdayMD", "==", md)), async (snap) => {
            let list = snap.docs.map(toPerson);
            if (list.length === 0) {
                // Older entries have no birthdayMD: look at the date itself.
                try { list = (await getDocs(base)).docs.map(toPerson).filter((p) => p.birthday?.slice(5, 10) === md); } catch { /* none */ }
            }
            setPeople(list.map(({ id, displayName, photoURL }) => ({ id, displayName, photoURL })));
        }, () => setPeople([]));
    }, []);

    if (people.length === 0) return null;
    const shown = people.slice(0, 3);
    return (
        <Tappable accessibilityRole="button" accessibilityLabel={`Gratulerer med dagen ${names(people)}`} onPress={() => router.push("/bursdag")} onLongPress={mine ? onReplay : undefined} style={styles.card}>
            <View style={styles.stack}>
                {shown.map((p, i) => (
                    <View key={p.id} style={[styles.avatar, { marginLeft: i === 0 ? 0 : -16, zIndex: shown.length - i }]}>
                        {p.photoURL ? <Image source={{ uri: p.photoURL }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Text style={styles.initial}>{p.displayName.trim().charAt(0).toUpperCase()}</Text>}
                    </View>
                ))}
                <Text style={styles.party}>🎉</Text>
            </View>
            <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={2}>Gratulerer med dagen {names(people)}!</Text>
                <Text style={styles.sub}>Trykk for å se bursdagene</Text>
            </View>
        </Tappable>
    );
}

const styles = StyleSheet.create({
    card: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: Palette.accentSoft, borderRadius: 24, borderCurve: "continuous", padding: 14 },
    stack: { flexDirection: "row", alignItems: "center" },
    avatar: { width: 56, height: 56, borderRadius: 28, overflow: "hidden", backgroundColor: Palette.surface, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: Palette.accentSoft },
    initial: { fontSize: 20, fontWeight: "700", color: Palette.accent },
    party: { position: "absolute", right: -10, bottom: -8, fontSize: 24, zIndex: 20, elevation: 20 },
    title: { fontSize: 18, lineHeight: 22, fontWeight: "800", color: Palette.ink },
    sub: { fontSize: 14, color: Palette.secondary, marginTop: 2 },
});
