// lib/firebaseClient.ts
import { initializeApp, getApps, getApp, FirebaseError } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";


import { Platform } from "react-native";
import { authStorage } from "./authStorage";
import {
    initializeAuth,
    getReactNativePersistence,
    getAuth,
} from "firebase/auth";

const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY!,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN!,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID!,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID!,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function initializeClientAuth() {
    if (Platform.OS === "web") return getAuth(app);
    try {
        return initializeAuth(app, { persistence: getReactNativePersistence(authStorage) });
    } catch (error) {
        if (error instanceof FirebaseError && error.code === "auth/already-initialized") return getAuth(app);
        throw error;
    }
}

export const auth = initializeClientAuth();

export const functions = getFunctions(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
