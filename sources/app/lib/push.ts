import * as Notifications from "expo-notifications";
import { Linking, Platform } from "react-native";
import { db } from "@/lib/firebaseClient";
import { doc, getDoc, setDoc, arrayUnion, arrayRemove, serverTimestamp } from "firebase/firestore";

export async function ensureAndroidChannel() {
    if (Platform.OS !== "android") return;

    await Notifications.setNotificationChannelAsync("default", {
        name: "Default",
        importance: Notifications.AndroidImportance.MAX,
        sound: "default",
    });
}

export async function isPushRegistered(uid: string) {
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) return false;

    const [{ data: token }, user] = await Promise.all([
        Notifications.getDevicePushTokenAsync(),
        getDoc(doc(db, "users", uid)),
    ]);
    const tokens = user.data()?.fcmTokens;
    return Array.isArray(tokens) && tokens.includes(token);
}

export async function requestNotificationPermission() {
    await ensureAndroidChannel();
    const current = await Notifications.getPermissionsAsync();

    if (current.status === "granted") {
        return { granted: true as const, status: current.status };
    }

    const req = await Notifications.requestPermissionsAsync();
    return { granted: req.granted, status: req.status };
}

export async function openAppSettings() {
    // åpner appens innstillinger (iOS/Android)
    await Linking.openSettings();
}

export async function registerPushToken(uid: string) {
    // Forutsetter at permission er granted
    const deviceToken = (await Notifications.getDevicePushTokenAsync()).data;

    await setDoc(
        doc(db, "users", uid),
        {
            fcmTokens: arrayUnion(deviceToken),
            notificationsEnabled: true,
            pushUpdatedAt: serverTimestamp(),
        },
        { merge: true }
    );

    return deviceToken;
}

export async function unregisterPushToken(uid: string) {
    // Henter token for denne enheten og fjerner den fra arrayen
    const deviceToken = (await Notifications.getDevicePushTokenAsync()).data;

    await setDoc(
        doc(db, "users", uid),
        {
            fcmTokens: arrayRemove(deviceToken),
            notificationsEnabled: false,
            pushUpdatedAt: serverTimestamp(),
        },
        { merge: true }
    );

    return deviceToken;
}
