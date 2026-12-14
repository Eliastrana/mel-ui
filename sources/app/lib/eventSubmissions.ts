import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, deleteField, doc, getDoc, onSnapshot, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebaseClient";
import { useAuth } from "@/components/auth/AuthProvider";
import { cleanRecurrence, type Recurrence } from "@/lib/recurrence";

/** Ticket sales for an event: price in NOK (0 = free), capacity left out = no limit. */
export type TicketType = { name: string; price: number };
export type Tickets = { enabled: boolean; price: number; capacity?: number | null; types?: TicketType[] };

export type EventSubmission = {
    id: string;
    title: string;
    description?: string;
    location?: string;
    /** ISO timestamps. */
    date: string;
    endTime?: string;
    /** Storage path of the attached photo, if any. */
    imagePath?: string;
    /** "new" = a new event; "change" = a proposed change to the Sanity event `targetId`. */
    kind?: "new" | "change" | "delete";
    /** An admin removed the event directly (a log entry, not a suggestion). */
    direct?: boolean;
    isRecurring?: boolean;
    recurrence?: Recurrence;
    tickets?: Tickets;
    targetId?: string;
    targetTitle?: string;
    submitterPhoto?: string;
    reviewedBy?: string;
    reviewedByName?: string;
    reviewedAt?: Date;
    submittedBy: string;
    submitterName?: string;
    status: "pending" | "approved" | "rejected";
    createdAt?: Date;
};

export type SubmissionInput = { title: string; description: string; location: string; date: Date; endTime?: Date | null; photoUri?: string | null; recurrence?: Recurrence | null; tickets?: Tickets | null; change?: { targetId: string; targetTitle: string } };

const cleanTickets = (t: Tickets): Tickets => {
    if (!t.enabled) return { enabled: false, price: 0 };
    const types = (t.types ?? []).map((x) => ({ name: x.name.trim().slice(0, 40), price: Math.max(0, Math.round(x.price || 0)) })).filter((x) => x.name).slice(0, 8);
    const price = types.length ? Math.min(...types.map((x) => x.price)) : Math.max(0, Math.round(t.price || 0));
    return { enabled: true, price, ...(types.length ? { types } : {}), ...(t.capacity && t.capacity > 0 ? { capacity: Math.round(t.capacity) } : {}) };
};

/** Suggest an event. It waits in `eventSubmissions` until an admin approves it. */
export async function submitEvent(uid: string, name: string | null | undefined, input: SubmissionInput, photoURL?: string | null) {
    const data: Record<string, unknown> = {
        title: input.title.trim(),
        description: input.description.trim(),
        location: input.location.trim(),
        date: input.date.toISOString(),
        submittedBy: uid,
        submitterName: (name ?? "").trim().slice(0, 80),
        status: "pending",
        kind: input.change ? "change" : "new",
        createdAt: serverTimestamp(),
    };
    if (photoURL) data.submitterPhoto = photoURL;
    if (input.recurrence) { data.isRecurring = true; data.recurrence = JSON.parse(JSON.stringify(cleanRecurrence(input.recurrence))); }
    if (input.tickets) data.tickets = cleanTickets(input.tickets);
    if (input.change) { data.targetId = input.change.targetId; data.targetTitle = input.change.targetTitle; }
    if (input.endTime) data.endTime = input.endTime.toISOString();
    if (input.photoUri) {
        const path = `eventSubmissions/${uid}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.jpg`;
        const blob = await (await fetch(input.photoUri)).blob();
        await uploadBytes(ref(storage, path), blob, { contentType: "image/jpeg" });
        data.imagePath = path;
    }
    await addDoc(collection(db, "eventSubmissions"), data);
}

/** Is the signed-in user an admin (a doc in `admins/{uid}`, made in the Firebase console)? */
export function useIsAdmin() {
    const { user } = useAuth();
    const uid = user?.uid;
    const [admin, setAdmin] = useState(false);
    useEffect(() => {
        if (!uid) { setAdmin(false); return; }
        return onSnapshot(doc(db, "admins", uid), (s) => setAdmin(s.exists()), () => setAdmin(false));
    }, [uid]);
    return admin;
}

/** The suggestions waiting for approval, oldest first. Only admins are allowed to read them. */
export function usePendingSubmissions(enabled: boolean) {
    const [items, setItems] = useState<EventSubmission[] | null>(null);
    useEffect(() => {
        if (!enabled) { setItems(null); return; }
        return onSnapshot(
            query(collection(db, "eventSubmissions"), where("status", "==", "pending")),
            (snap) => {
                const rows = snap.docs.map((d) => {
                    const v = d.data() as any;
                    return { id: d.id, ...v, createdAt: v.createdAt?.toDate?.() } as EventSubmission;
                });
                rows.sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
                setItems(rows);
            },
            () => setItems([]),
        );
    }, [enabled]);
    return items;
}

type Edits = { title?: string; description?: string; location?: string; date?: string; endTime?: string };

const FUNCTIONS_BASE = "https://europe-west1-meloya-b803e.cloudfunctions.net";

/**
 * Calls a Cloud Function with a plain fetch. It speaks the callable protocol (`{data}` in, `{result}` or `{error}` out);
 * the Firebase SDK's own callable client failed here before sending anything.
 */
export async function callFunction<T>(name: string, payload: unknown): Promise<T> {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error("Du er ikke logget inn.");
    const res = await fetch(`${FUNCTIONS_BASE}/${name}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ data: payload }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || json?.error) throw new Error(json?.error?.message ?? `Feil ${res.status}`);
    return json?.result as T;
}

const review = (payload: { id: string; action: "approve" | "reject"; edits?: Edits }) => callFunction<{ status: string }>("reviewEventSubmission", payload);

export const approveSubmission = (id: string, edits?: Edits) => review({ id, action: "approve", edits });
export const rejectSubmission = (id: string) => review({ id, action: "reject" });

/** A download URL for a submission's photo (for the admin to look at). */
export const submissionPhotoUrl = (path: string) => getDownloadURL(ref(storage, path));

/** The signed-in user's own suggestions that are still waiting for an admin. */
export function useMyPendingSubmissions() {
    const { user } = useAuth();
    const uid = user?.uid;
    const [items, setItems] = useState<EventSubmission[]>([]);
    useEffect(() => {
        if (!uid) { setItems([]); return; }
        return onSnapshot(
            query(collection(db, "eventSubmissions"), where("submittedBy", "==", uid)),
            (snap) => {
                const rows = snap.docs.map((d) => {
                    const v = d.data() as any;
                    return { id: d.id, ...v, createdAt: v.createdAt?.toDate?.() } as EventSubmission;
                }).filter((r) => r.status === "pending");
                rows.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                setItems(rows);
            },
            () => setItems([]),
        );
    }, [uid]);
    return items;
}

/** Withdraw one of your own suggestions that has not been handled yet. */
export async function deleteSubmission(s: Pick<EventSubmission, "id" | "imagePath">) {
    await deleteDoc(doc(db, "eventSubmissions", s.id));
    if (s.imagePath) await deleteObject(ref(storage, s.imagePath)).catch(() => undefined);
}

/** Fetch one suggestion (for editing). */
export async function getSubmission(id: string): Promise<EventSubmission | null> {
    const snap = await getDoc(doc(db, "eventSubmissions", id));
    if (!snap.exists()) return null;
    const v = snap.data() as any;
    return { id: snap.id, ...v, createdAt: v.createdAt?.toDate?.() } as EventSubmission;
}

/** Change a suggestion that is still waiting for an admin. A new photo replaces (and deletes) the old one. */
export async function updateSubmission(uid: string, current: Pick<EventSubmission, "id" | "imagePath">, input: Omit<SubmissionInput, "change">) {
    const data: Record<string, unknown> = {
        title: input.title.trim(),
        description: input.description.trim(),
        location: input.location.trim(),
        date: input.date.toISOString(),
        endTime: input.endTime ? input.endTime.toISOString() : deleteField(),
        isRecurring: input.recurrence ? true : deleteField(),
        recurrence: input.recurrence ? JSON.parse(JSON.stringify(cleanRecurrence(input.recurrence))) : deleteField(),
        tickets: input.tickets ? cleanTickets(input.tickets) : deleteField(),
    };
    let oldToDelete: string | undefined;
    if (input.photoUri) {
        const path = `eventSubmissions/${uid}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.jpg`;
        const blob = await (await fetch(input.photoUri)).blob();
        await uploadBytes(ref(storage, path), blob, { contentType: "image/jpeg" });
        data.imagePath = path;
        oldToDelete = current.imagePath;
    }
    await updateDoc(doc(db, "eventSubmissions", current.id), data);
    if (oldToDelete) await deleteObject(ref(storage, oldToDelete)).catch(() => undefined);
}

/** Every suggestion an admin has already approved or rejected, newest first (the log). Only admins may read them. */
export function useHandledSubmissions(enabled: boolean) {
    const [items, setItems] = useState<EventSubmission[] | null>(null);
    useEffect(() => {
        if (!enabled) { setItems(null); return; }
        return onSnapshot(
            query(collection(db, "eventSubmissions"), where("status", "in", ["approved", "rejected"])),
            (snap) => {
                const rows = snap.docs.map((d) => {
                    const v = d.data() as any;
                    return { id: d.id, ...v, createdAt: v.createdAt?.toDate?.(), reviewedAt: v.reviewedAt?.toDate?.() } as EventSubmission;
                });
                rows.sort((a, b) => (b.reviewedAt?.getTime() ?? 0) - (a.reviewedAt?.getTime() ?? 0));
                setItems(rows);
            },
            () => setItems([]),
        );
    }, [enabled]);
    return items;
}

/** Suggest that an event is removed. An admin has to approve it. */
export async function submitDeletion(uid: string, name: string | null | undefined, target: { id: string; title: string; date: string }, photoURL?: string | null) {
    const data: Record<string, unknown> = {
        kind: "delete",
        title: target.title.slice(0, 150),
        targetId: target.id.replace(/^drafts\./, ""),
        targetTitle: target.title.slice(0, 150),
        date: target.date,
        submittedBy: uid,
        submitterName: (name ?? "").trim().slice(0, 80),
        status: "pending",
        createdAt: serverTimestamp(),
    };
    if (photoURL) data.submitterPhoto = photoURL;
    await addDoc(collection(db, "eventSubmissions"), data);
}

/** Admins only: delete an event right away. */
export const deleteEventNow = (id: string, title: string) => callFunction<{ status: string }>("deleteEventAsAdmin", { id, title });
