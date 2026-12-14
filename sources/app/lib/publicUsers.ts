// lib/publicUsers.ts
import { db } from "@/lib/firebaseClient";
import {
    collection,
    doc,
    getDoc,
    onSnapshot,
    setDoc,
    type DocumentData,
    type Unsubscribe,
} from "firebase/firestore";

export type PublicUser = {
    displayName?: string;
    photoURL?: string | null;
    meloymojiModelUrl?: string | null;
    meloyverseLat?: number | null;
    meloyverseLng?: number | null;
};

export async function upsertPublicUser(
    uid: string,
    profile: Partial<PublicUser>,
): Promise<void> {
    const ref = doc(db, "publicUsers", uid);
    const data: Partial<PublicUser> = {};

    if (profile.displayName !== undefined) data.displayName = profile.displayName;
    if (profile.photoURL !== undefined) data.photoURL = profile.photoURL ?? null;
    if (profile.meloymojiModelUrl !== undefined)
        data.meloymojiModelUrl = profile.meloymojiModelUrl ?? null;
    if (profile.meloyverseLat !== undefined)
        data.meloyverseLat = profile.meloyverseLat ?? null;
    if (profile.meloyverseLng !== undefined)
        data.meloyverseLng = profile.meloyverseLng ?? null;

    await setDoc(ref, data, { merge: true });
}

export async function getPublicUser(uid: string): Promise<PublicUser | null> {
    const ref = doc(db, "publicUsers", uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;

    const v = snap.data() as DocumentData;
    return {
        displayName: (v.displayName as string | undefined) ?? "Ukjent bruker",
        photoURL: (v.photoURL as string | null | undefined) ?? null,
        meloymojiModelUrl:
            (v.meloymojiModelUrl as string | null | undefined) ?? null,
        meloyverseLat: (v.meloyverseLat as number | null | undefined) ?? null,
        meloyverseLng: (v.meloyverseLng as number | null | undefined) ?? null,
    };
}

export function subscribePublicUsersProfiles(
    cb: (map: Map<string, PublicUser>) => void,
): Unsubscribe {
    const colRef = collection(db, "publicUsers");

    return onSnapshot(colRef, (snap) => {
        const m = new Map<string, PublicUser>();

        snap.forEach((docSnap) => {
            const v = docSnap.data() as DocumentData;
            m.set(docSnap.id, {
                displayName: (v.displayName as string | undefined) ?? "Ukjent bruker",
                photoURL: (v.photoURL as string | null | undefined) ?? null,
                meloymojiModelUrl:
                    (v.meloymojiModelUrl as string | null | undefined) ?? null,
                meloyverseLat: (v.meloyverseLat as number | null | undefined) ?? null,
                meloyverseLng: (v.meloyverseLng as number | null | undefined) ?? null,
            });
        });

        cb(m);
    });
}
