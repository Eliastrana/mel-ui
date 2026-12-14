// lib/reactions.ts
import { db } from "@/lib/firebaseClient";
import {
    collection,
    doc,
    onSnapshot,
    query,
    runTransaction,
    serverTimestamp,
    type Unsubscribe,
    type DocumentData,
    type Timestamp,
    setDoc,
    deleteDoc,
} from "firebase/firestore";

const safe = (s: string) => s.replaceAll("/", "_");

export type ReactionDoc = {
    id: string; // reactionId
    emoji: string; // legacy: web path ("/reactions/like.png")
    users: string[]; // uid-er
};

export type MyReaction = {
    id: string;
    occurrenceId: string;
    reactionId: string;
    emoji: string;
    createdAt?: Date;
};

export function subscribeReactions(
    occurrenceId: string,
    cb: (rows: ReactionDoc[]) => void,
): Unsubscribe {
    const occId = safe(occurrenceId);
    const q = query(collection(db, "events", occId, "reactions"));

    return onSnapshot(q, (snap) => {
        cb(
            snap.docs.map((d) => {
                const v = d.data() as DocumentData;
                return {
                    id: d.id,
                    emoji: (v.emoji as string) ?? "",
                    users: (Array.isArray(v.users) ? v.users : []) as string[],
                };
            }),
        );
    });
}

export function subscribeMyReactions(
    uid: string,
    cb: (rows: MyReaction[]) => void,
): Unsubscribe {
    const q = query(collection(db, "users", uid, "reactions"));
    return onSnapshot(q, (snap) =>
        cb(
            snap.docs.map((d) => {
                const v = d.data() as DocumentData;
                return {
                    id: d.id,
                    occurrenceId: v.occurrenceId as string,
                    reactionId: v.reactionId as string,
                    emoji: (v.emoji as string) ?? "",
                    createdAt: (v.createdAt as Timestamp | undefined)?.toDate(),
                };
            }),
        ),
    );
}

export async function toggleReaction(
    occurrenceId: string,
    reactionId: string,
    emoji: string, // web path string (for kompatibilitet)
    uid: string,
) {
    const occId = safe(occurrenceId);

    const eventReactionRef = doc(db, "events", occId, "reactions", reactionId);

    const userReactionId = `${occId}_${reactionId}`;
    const userReactionRef = doc(db, "users", uid, "reactions", userReactionId);

    const nowActive = await runTransaction(db, async (tx) => {
        const snap = await tx.get(eventReactionRef);
        const data = snap.data() as DocumentData | undefined;

        const existingUsers: string[] = Array.isArray(data?.users)
            ? (data!.users as string[])
            : [];
        const hasUser = existingUsers.includes(uid);

        const newUsers = hasUser
            ? existingUsers.filter((u) => u !== uid)
            : [...existingUsers, uid];

        const payload = { emoji, users: newUsers };

        if (snap.exists()) tx.update(eventReactionRef, payload);
        else tx.set(eventReactionRef, payload);

        return !hasUser;
    });

    if (nowActive) {
        await setDoc(
            userReactionRef,
            { occurrenceId: occId, reactionId, emoji, createdAt: serverTimestamp() },
            { merge: true },
        );
    } else {
        await deleteDoc(userReactionRef).catch(() => {});
    }
}
