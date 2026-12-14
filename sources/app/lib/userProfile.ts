// lib/userProfile.ts
import { db, auth, storage } from "@/lib/firebaseClient";
import { upsertPublicBirthday, removePublicBirthday } from "@/lib/birthdays";
import { upsertPublicUser } from "@/lib/publicUsers";

import {
    doc,
    setDoc,
    onSnapshot,
    type Unsubscribe,
    type DocumentData,
    type Timestamp,
} from "firebase/firestore";

import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { updateProfile as updateAuthProfile } from "firebase/auth";

export type UserProfile = {
    displayName?: string | null;
    birthday?: string | null;
    email?: string | null;
    photoURL?: string | null;
    createdAt?: Date;
    meloymojiModelUrl?: string | null;
};

export function subscribeUserProfile(
    uid: string,
    cb: (profile: UserProfile | null) => void,
): Unsubscribe {
    const refDoc = doc(db, "users", uid);

    return onSnapshot(refDoc, (snap) => {
        if (!snap.exists()) return cb(null);
        const v = snap.data() as DocumentData;

        cb({
            displayName: (v.displayName as string | null) ?? null,
            birthday: (v.birthday as string | null) ?? null,
            email: (v.email as string | null) ?? null,
            photoURL: (v.photoURL as string | null) ?? null,
            createdAt: (v.createdAt as Timestamp | undefined)?.toDate(),
            meloymojiModelUrl: (v.meloymojiModelUrl as string | null) ?? null,
        });
    });
}

export async function upsertBirthday(uid: string, birthday: string | null) {
    const refDoc = doc(db, "users", uid);

    await setDoc(refDoc, { birthday: birthday ?? null }, { merge: true });

    if (birthday) {
        const u = auth.currentUser;
        await upsertPublicBirthday(uid, {
            displayName: u?.displayName ?? "Ukjent",
            photoURL: u?.photoURL ?? null,
            birthday,
        });
    } else {
        await removePublicBirthday(uid);
    }
}

/**
 * React Native / Expo:
 * - Ikke bruk File. Bruk en local URI fra f.eks. expo-image-picker.
 * - `uri` kan være "file://..." eller "ph://..." (iOS).
 */
export async function updateProfilePhotoFromUri(
    uid: string,
    uri: string,
    opts?: { contentType?: string; ext?: string },
): Promise<void> {
    if (!uri) return;

    const ext = (opts?.ext ?? "jpg").toLowerCase();
    const safeExt = ext === "jpeg" ? "jpg" : ext;
    const contentType =
        opts?.contentType ?? (safeExt === "png" ? "image/png" : "image/jpeg");

    const storageRef = ref(storage, `profilePictures/${uid}/avatar.${safeExt}`);

    // Expo/RN: hent som blob
    const res = await fetch(uri);
    const blob = await res.blob();

    await uploadBytes(storageRef, blob, { contentType });

    // The picture is overwritten in place, so the plain URL never changes; a version tag stops the old one being served
    // from an image cache.
    const base = await getDownloadURL(storageRef);
    const downloadURL = `${base}${base.includes("?") ? "&" : "?"}v=${Date.now()}`;

    // Oppdater privat profil
    await setDoc(doc(db, "users", uid), { photoURL: downloadURL }, { merge: true });

    // Oppdater Firebase Auth user (for display i app / andre steder)
    const currentUser = auth.currentUser;
    if (currentUser && currentUser.uid === uid) {
        await updateAuthProfile(currentUser, { photoURL: downloadURL });
    }

    // Oppdater public user mirror (om dere bruker det i appen)
    const displayName = currentUser?.displayName ?? "Ukjent bruker";
    await upsertPublicUser(uid, { displayName, photoURL: downloadURL });
}

export async function saveMeloymojiModel(uid: string, modelUrl: string | null) {
    const refDoc = doc(db, "users", uid);

    await setDoc(refDoc, { meloymojiModelUrl: modelUrl ?? null }, { merge: true });

    const currentUser = auth.currentUser;
    const displayName = currentUser?.displayName ?? "Ukjent bruker";

    await upsertPublicUser(uid, { displayName, meloymojiModelUrl: modelUrl ?? null });
}
