import { Platform } from "react-native";
// components/auth/AuthProvider.tsx
import React, { createContext, useContext, useEffect, useState } from "react";
import * as SplashScreen from "expo-splash-screen";
import type { User } from "firebase/auth";
import {
    GoogleAuthProvider,
    OAuthProvider,
    onAuthStateChanged,
    signOut as fbSignOut,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    sendPasswordResetEmail,
    updateProfile,
    signInWithCredential,
} from "firebase/auth";

import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";

import googleServices from "@/google-services.json";
import { auth } from "@/lib/firebaseClient";
import { upsertPublicUser } from "@/lib/publicUsers"; // ✅ NEW

WebBrowser.maybeCompleteAuthSession();

type AuthCtx = {
    user: User | null;
    loading: boolean;

    signInWithGoogle: () => Promise<void>;
    signInWithApple: () => Promise<void>;
    /** True when the account has no name (Apple can withhold it). The app asks for one. */
    needsName: boolean;
    setDisplayName: (name: string) => Promise<void>;

    signOut: () => Promise<void>;
    signInWithEmail: (email: string, password: string) => Promise<void>;
    signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

// --- Apple helpers ---
function randomNonce(length = 32) {
    const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    let result = "";
    for (let i = 0; i < length; i++) result += chars[Math.floor(Math.random() * chars.length)];
    return result;
}

async function sha256(input: string) {
    return await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, input);
}

function fullNameToDisplayName(
    fullName?: AppleAuthentication.AppleAuthenticationFullName | null,
): string | null {
    if (!fullName) return null;
    const given = fullName.givenName?.trim() ?? "";
    const family = fullName.familyName?.trim() ?? "";
    const combined = `${given} ${family}`.trim();
    return combined.length ? combined : null;
}

const androidWebClientId = googleServices.client
    .find(({ client_info }) => client_info.android_client_info.package_name === "no.meloya.app")
    ?.oauth_client.find((client) => client.client_type === 3)?.client_id;

export const googleSignInConfigured = Boolean(Platform.select({
    ios: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    android: androidWebClientId,
    default: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
}));

function GoogleEnabledAuthProvider({ children }: { children: React.ReactNode }) {
    const google = Google.useAuthRequest({
        iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
        webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    });
    return <AuthProviderCore google={google}>{children}</AuthProviderCore>;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    return Platform.OS !== "android" && googleSignInConfigured
        ? <GoogleEnabledAuthProvider>{children}</GoogleEnabledAuthProvider>
        : <AuthProviderCore>{children}</AuthProviderCore>;
}

function AuthProviderCore({ children, google }: { children: React.ReactNode; google?: ReturnType<typeof Google.useAuthRequest> }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [, setNameVersion] = useState(0);
    // The root layout keeps the launch screen up until this point.
    useEffect(() => { if (!loading) void SplashScreen.hideAsync().catch(() => {}); }, [loading]);
    const response = google?.[1];
    const promptAsync = google?.[2];

    // ✅ Helper to keep publicUsers mirror in sync
    const mirrorToPublicUser = async (u: User) => {
        // Never overwrite a real name with a placeholder: Apple only sends the name the first time.
        const name = u.displayName?.trim();
        await upsertPublicUser(u.uid, { ...(name ? { displayName: name } : {}), photoURL: u.photoURL ?? null });
    };

    // ✅ Auth state subscription + public user mirroring
    useEffect(() => {
        const unsub = onAuthStateChanged(auth, (u) => {
            setUser(u);
            setLoading(false);

            if (u) {
                mirrorToPublicUser(u).catch((err) => {
                    console.error("[AuthProvider] Failed to upsert public user:", err);
                });
            }
        });

        return () => unsub();
    }, []);

    // ✅ When Google auth-session returns token → log in to Firebase → mirror public user
    useEffect(() => {
        (async () => {
            if (response?.type !== "success") return;

            const idToken =
                // @ts-ignore
                response.authentication?.idToken ??
                // @ts-ignore
                response.params?.id_token;

            if (!idToken) return;

            const credential = GoogleAuthProvider.credential(idToken);
            await signInWithCredential(auth, credential);

            const u = auth.currentUser;
            if (u) {
                mirrorToPublicUser(u).catch((err) => {
                    console.error("[AuthProvider] Failed to upsert public user after Google sign-in:", err);
                });
            }
        })();
    }, [response]);

    const signInWithGoogle = async () => {
        if (Platform.OS === "android" && androidWebClientId) {
            const { GoogleSignin, isSuccessResponse } = await import("@react-native-google-signin/google-signin");
            GoogleSignin.configure({ webClientId: androidWebClientId });
            await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
            const result = await GoogleSignin.signIn();
            if (!isSuccessResponse(result)) {
                throw Object.assign(new Error("Google-pålogging avbrutt."), { code: "ERR_CANCELED" });
            }
            if (!result.data.idToken) throw new Error("Mangler ID-token fra Google.");
            await signInWithCredential(auth, GoogleAuthProvider.credential(result.data.idToken));
            return;
        }

        // uses system browser / ASWebAuthenticationSession
        if (!promptAsync) throw new Error("Google-pålogging er ikke konfigurert på denne plattformen.");
        await promptAsync();
        // public mirroring happens in the response effect + onAuthStateChanged
    };

    const signInWithApple = async () => {
        // Apple works only on iOS + real device (not simulator)
        const available = await AppleAuthentication.isAvailableAsync();
        if (!available) {
            throw new Error("Apple Sign In er ikke tilgjengelig på denne enheten.");
        }

        const rawNonce = randomNonce();
        const hashedNonce = await sha256(rawNonce);

        const appleRes = await AppleAuthentication.signInAsync({
            requestedScopes: [
                AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
                AppleAuthentication.AppleAuthenticationScope.EMAIL,
            ],
            nonce: hashedNonce,
        });

        if (!appleRes.identityToken) {
            throw new Error("Mangler identityToken fra Apple.");
        }

        const provider = new OAuthProvider("apple.com");
        const credential = provider.credential({
            idToken: appleRes.identityToken,
            rawNonce,
        });

        await signInWithCredential(auth, credential);

        // ✅ Optional but helpful: set displayName from Apple fullName (often only available first time)
        const u = auth.currentUser;
        if (u) {
            const appleName = fullNameToDisplayName(appleRes.fullName);
            if (!u.displayName && appleName) {
                try {
                    await updateProfile(u, { displayName: appleName });
                } catch (err) {
                    console.warn("[AuthProvider] Failed to update displayName from Apple fullName:", err);
                }
            }

            mirrorToPublicUser(auth.currentUser ?? u).catch((err) => {
                console.error("[AuthProvider] Failed to upsert public user after Apple sign-in:", err);
            });
        }
    };

    const signInWithEmail = async (email: string, password: string) => {
        await signInWithEmailAndPassword(auth, email, password);

        const u = auth.currentUser;
        if (u) {
            mirrorToPublicUser(u).catch((err) => {
                console.error("[AuthProvider] Failed to upsert public user after email sign-in:", err);
            });
        }
    };

    const signUpWithEmail = async (name: string, email: string, password: string) => {
        const trimmedName = name?.trim();
        const cred = await createUserWithEmailAndPassword(auth, email, password);

        if (trimmedName) {
            await updateProfile(cred.user, { displayName: trimmedName });
        }

        const u = auth.currentUser;
        if (u) {
            // mirror using the best available name
            const displayName = u.displayName ?? trimmedName ?? "Ukjent bruker";
            const photoURL = u.photoURL ?? null;

            upsertPublicUser(u.uid, { displayName, photoURL }).catch((err) => {
                console.error("[AuthProvider] Failed to upsert public user after sign-up:", err);
            });
        }
    };

    const resetPassword = async (email: string) => {
        await sendPasswordResetEmail(auth, email);
    };

    const signOut = async () => {
        const usedGoogle = user?.providerData.some((provider) => provider.providerId === "google.com");
        await fbSignOut(auth);
        if (Platform.OS === "android" && androidWebClientId && usedGoogle) {
            try {
                const { GoogleSignin } = await import("@react-native-google-signin/google-signin");
                GoogleSignin.configure({ webClientId: androidWebClientId });
                await GoogleSignin.signOut();
            } catch (error) {
                if (__DEV__) console.warn("[AuthProvider] Google sign-out failed:", error);
            }
        }
    };

    const setDisplayName = async (name: string) => {
        const u = auth.currentUser;
        const clean = name.trim().replace(/\s+/g, " ");
        if (!u || clean.length < 2) throw new Error("Skriv inn navnet ditt.");
        await updateProfile(u, { displayName: clean });
        await upsertPublicUser(u.uid, { displayName: clean, photoURL: u.photoURL ?? null });
        // updateProfile mutates the same User object; bump a counter so everything reading it re-renders.
        setNameVersion((v) => v + 1);
    };

    const needsName = !!user && !user.displayName?.trim();

    const value: AuthCtx = {
            user,
            loading,
            needsName,
            setDisplayName,
            signInWithGoogle,
            signInWithApple,
            signOut,
            signInWithEmail,
            signUpWithEmail,
            resetPassword,
    };

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
    const v = useContext(Ctx);
    if (!v) throw new Error("useAuth must be used within <AuthProvider>");
    return v;
}
