import { Palette } from "@/constants/theme";
// components/GreetingCard.tsx
import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebaseClient";
import { subscribeUserProfile, type UserProfile } from "@/lib/userProfile";

type Props = {
    // Optional override if you already have the name in the parent
    nameOverride?: string | null;

    // Optional: force a specific hour (useful for tests)
    now?: Date;

    // "light" = white text for use over photos
    tone?: "dark" | "light";
};

export function greetingForHour(hour: number) {
    // Norway-ish friendly buckets
    if (hour >= 5 && hour < 10) return "God morgen";
    if (hour >= 10 && hour < 14) return "God formiddag";
    if (hour >= 14 && hour < 18) return "God ettermiddag";
    return "God kveld";
}

export function firstNameFrom(displayName?: string | null) {
    if (!displayName) return null;
    const trimmed = displayName.trim();
    if (!trimmed) return null;
    return trimmed.split(/\s+/)[0] ?? null;
}

/** The user's first name: the override, then the Firestore profile, then the sign-in name. */
export function useFirstName(nameOverride?: string | null) {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [signedInName, setSignedInName] = useState<string | null>(null);

    // Subscribe to auth + Firestore user profile
    useEffect(() => {
        let unsubProfile: (() => void) | null = null;

        const unsubAuth = onAuthStateChanged(auth, (user) => {
            // Stop previous profile subscription if user changes
            if (unsubProfile) {
                unsubProfile();
                unsubProfile = null;
            }

            if (!user) {
                setProfile(null);
                setSignedInName(null);
                return;
            }

            setSignedInName(user.displayName ?? null);
            unsubProfile = subscribeUserProfile(user.uid, setProfile);
        });

        return () => {
            if (unsubProfile) unsubProfile();
            unsubAuth();
        };
    }, []);

    return useMemo(() => {
        // Priority: override -> profile -> auth displayName -> fallback
        return firstNameFrom(nameOverride) ?? firstNameFrom(profile?.displayName) ?? firstNameFrom(signedInName) ?? null;
    }, [nameOverride, profile?.displayName, signedInName]);
}

export default function GreetingCard({ nameOverride, now, tone = "dark" }: Props) {
    const hour = (now ?? new Date()).getHours();
    const greeting = useMemo(() => greetingForHour(hour), [hour]);
    const name = useFirstName(nameOverride);

    return (
        <View style={styles.card}>
            <Text style={[styles.title, tone === "light" && { color: "#fff" }]}>{greeting}{name ? <Text style={styles.name}>, {name}</Text> : ""}</Text>

        </View>
    );
}
const styles = StyleSheet.create({
    card: { paddingVertical: 8, gap: 8 },
    eyebrow: { fontSize: 14, fontWeight: '600', color: Palette.accent },
    title: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -1, color: Palette.ink },
    name: { textTransform: 'capitalize' },
    subtitle: { fontSize: 15, lineHeight: 22, color: Palette.secondary },
});
