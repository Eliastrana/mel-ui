import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Switch } from "react-native";
import { useFocusEffect } from "expo-router";
import { Palette } from "@/constants/theme";
import {
    isPushRegistered,
    openAppSettings,
    registerPushToken,
    requestNotificationPermission,
    unregisterPushToken,
} from "@/lib/push";

export function NotificationToggle({ uid }: { uid: string }) {
    const [enabled, setEnabled] = useState(false);
    const [busy, setBusy] = useState(false);
    const [checking, setChecking] = useState(true);

    useFocusEffect(useCallback(() => {
        let active = true;
        setChecking(true);
        void isPushRegistered(uid).then((registered) => {
            if (active) setEnabled(registered);
        }).catch(() => {
            if (active) setEnabled(false);
        }).finally(() => {
            if (active) setChecking(false);
        });
        return () => { active = false; };
    }, [uid]));

    async function onToggle(next: boolean) {
        if (busy) return;
        setBusy(true);

        try {
            if (next) {
                const res = await requestNotificationPermission();

                if (!res.granted) {
                    setEnabled(false);

                    Alert.alert(
                        "Varsler er avslått",
                        "Du må tillate varsler for å få push. Vil du åpne innstillinger?",
                        [
                            { text: "Ikke nå", style: "cancel" },
                            { text: "Åpne innstillinger", onPress: openAppSettings },
                        ]
                    );
                    return;
                }

                await registerPushToken(uid);
                setEnabled(true);
            } else {
                // Skru av: fjern tokenet for denne enheten
                await unregisterPushToken(uid);
                setEnabled(false);
            }
        } catch (e) {
            console.warn("Notification toggle failed:", e);
            Alert.alert("Kunne ikke endre varsler", "Prøv igjen om litt.");
            // revert UI
            setEnabled(!next);
        } finally {
            setBusy(false);
        }
    }

    // Rendered inline inside a settings row: just the native switch.
    return busy || checking ? <ActivityIndicator /> : <Switch value={enabled} onValueChange={onToggle} trackColor={{ true: Palette.accent }} accessibilityLabel="Varsler" />;
}
