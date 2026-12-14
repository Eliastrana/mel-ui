// lib/rsvp.ts
import { db } from "@/lib/firebaseClient";
import { doc, setDoc, serverTimestamp, getDoc, deleteDoc } from "firebase/firestore";

const safe = (s: string) => s.replaceAll("/", "_");

export async function addRSVP(
    occurrenceId: string,
    uid: string,
    userMeta: {
        displayName?: string | null;
        email?: string | null;
        photoURL?: string | null;
        eventTitle?: string | null;
    },
) {
    const occ = safe(occurrenceId);

    // Public event RSVP (doc id = uid)
    const eventRef = doc(db, "events", occ, "rsvps", uid);
    await setDoc(eventRef, {
        userId: uid,
        displayName: userMeta.displayName ?? "Ukjent",
        photoURL: userMeta.photoURL ?? null,
        createdAt: serverTimestamp(),
    });

    // Private user mirror (for "Min side")
    const userRef = doc(db, "users", uid, "rsvps", occ);
    await setDoc(userRef, {
        occurrenceId: occ,
        eventTitle: userMeta.eventTitle ?? null,
        displayName: userMeta.displayName ?? "Ukjent",
        email: userMeta.email ?? "",
        photoURL: userMeta.photoURL ?? null,
        createdAt: serverTimestamp(),
    });
}

export async function hasRSVP(occurrenceId: string, uid: string) {
    const occ = safe(occurrenceId);
    const snap = await getDoc(doc(db, "events", occ, "rsvps", uid));
    return snap.exists();
}

export async function removeRSVP(occurrenceId: string, uid: string) {
    const occ = safe(occurrenceId);
    await deleteDoc(doc(db, "events", occ, "rsvps", uid));
    await deleteDoc(doc(db, "users", uid, "rsvps", occ));
}
