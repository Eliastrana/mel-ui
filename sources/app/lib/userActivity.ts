// lib/userActivity.ts
import { db } from "@/lib/firebaseClient";
import {
    collection,
    onSnapshot,
    orderBy,
    query,
    type Unsubscribe,
    type DocumentData,
    type Timestamp,
} from "firebase/firestore";

export type MyComment = {
    id: string;
    text: string;
    displayName: string;
    occurrenceId: string;
    eventTitle?: string | null;
    createdAt?: Date;
};

export type MyRSVP = {
    id: string;
    occurrenceId: string;
    eventTitle?: string | null;
    createdAt?: Date;
};

export type MyReaction = {
    id: string;
    occurrenceId: string;
    reactionId: string;
    createdAt?: Date;
};

export function subscribeMyComments(
    uid: string,
    cb: (rows: MyComment[]) => void,
): Unsubscribe {
    const q = query(
        collection(db, "users", uid, "comments"),
        orderBy("createdAt", "desc"),
    );

    return onSnapshot(q, (snap) =>
        cb(
            snap.docs.map((d) => {
                const v = d.data() as DocumentData;
                return {
                    id: d.id,
                    text: v.text as string,
                    displayName: (v.displayName as string) ?? "Ukjent",
                    occurrenceId: v.occurrenceId as string,
                    eventTitle: (v.eventTitle as string | null) ?? null,
                    createdAt: (v.createdAt as Timestamp | undefined)?.toDate(),
                };
            }),
        ),
    );
}

export function subscribeMyRSVPs(
    uid: string,
    cb: (rows: MyRSVP[]) => void,
): Unsubscribe {
    const q = query(
        collection(db, "users", uid, "rsvps"),
        orderBy("createdAt", "desc"),
    );

    return onSnapshot(q, (snap) =>
        cb(
            snap.docs.map((d) => {
                const v = d.data() as DocumentData;
                return {
                    id: d.id,
                    occurrenceId: v.occurrenceId as string,
                    eventTitle: (v.eventTitle as string | null) ?? null,
                    createdAt: (v.createdAt as Timestamp | undefined)?.toDate(),
                };
            }),
        ),
    );
}

export function subscribeMyReactions(
    uid: string,
    cb: (rows: MyReaction[]) => void,
): Unsubscribe {
    const q = query(
        collection(db, "users", uid, "reactions"),
        orderBy("createdAt", "desc"),
    );

    return onSnapshot(q, (snap) =>
        cb(
            snap.docs.map((d) => {
                const v = d.data() as DocumentData;
                return {
                    id: d.id,
                    occurrenceId: v.occurrenceId as string,
                    reactionId: v.reactionId as string,
                    createdAt: (v.createdAt as Timestamp | undefined)?.toDate(),
                };
            }),
        ),
    );
}
