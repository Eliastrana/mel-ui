import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, deleteField, doc, getDoc, onSnapshot, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import groq from "groq";
import { db, storage } from "@/lib/firebaseClient";
import sanityClient from "@/lib/sanity";
import { useAuth } from "@/components/auth/AuthProvider";
import { callFunction } from "@/lib/eventSubmissions";

export type NewsSubmission = {
    id: string;
    kind?: "new" | "change" | "delete";
    /** An admin removed the article directly (a log entry, not a suggestion). */
    direct?: boolean;
    title: string;
    excerpt?: string;
    kategoriId?: string;
    kategoriTitle?: string;
    journalistId?: string;
    /** An author who is not on the journalist list yet; created in Sanity when an admin approves. */
    journalistName?: string;
    mainImagePath?: string;
    mainImageRef?: string;
    /** Portable Text; images are Storage paths until an admin approves. */
    body?: any[];
    targetId?: string;
    targetTitle?: string;
    targetSlug?: string;
    submitterPhoto?: string;
    submittedBy: string;
    submitterName?: string;
    status: "pending" | "approved" | "rejected";
    slug?: string;
    reviewedBy?: string;
    reviewedByName?: string;
    reviewedAt?: Date;
    createdAt?: Date;
};

export type NewsInput = {
    title: string;
    excerpt: string;
    kategori?: { id: string; title: string } | null;
    /** The author, one of the journalists in Sanity. */
    journalistId?: string | null;
    journalistName?: string | null;
    /** A new cover photo (local file). */
    photoUri?: string | null;
    /** The article's current cover, when suggesting a change (kept unless a new photo is picked). */
    mainImageRef?: string;
    body: any[];
    change?: { targetId: string; targetTitle: string; targetSlug: string };
};

const fromDoc = (d: any): NewsSubmission => {
    const v = d.data();
    return { id: d.id, ...v, createdAt: v.createdAt?.toDate?.(), reviewedAt: v.reviewedAt?.toDate?.() } as NewsSubmission;
};

/** Uploads a local photo or video to Storage and returns its path. */
export async function uploadNewsMedia(uid: string, uri: string, kind: "image" | "video" = "image") {
    const ext = kind === "image" ? "jpg" : (uri.split("?")[0].split(".").pop() ?? "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4";
    const path = `newsSubmissions/${uid}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const blob = await (await fetch(uri)).blob();
    const contentType = kind === "image" ? "image/jpeg" : ext === "mov" ? "video/quicktime" : "video/mp4";
    await uploadBytes(ref(storage, path), blob, { contentType });
    return path;
}
export const uploadNewsPhoto = (uid: string, uri: string) => uploadNewsMedia(uid, uri, "image");

export const newsPhotoUrl = (path: string) => getDownloadURL(ref(storage, path));

/** Suggest an article (or, with `change`, a change to a published one). It waits until an admin approves it. */
export async function submitNews(uid: string, name: string | null | undefined, input: NewsInput, photoURL?: string | null) {
    const data: Record<string, unknown> = {
        title: input.title.trim(),
        excerpt: input.excerpt.trim(),
        body: input.body,
        submittedBy: uid,
        submitterName: (name ?? "").trim().slice(0, 80),
        status: "pending",
        kind: input.change ? "change" : "new",
        createdAt: serverTimestamp(),
    };
    if (photoURL) data.submitterPhoto = photoURL;
    if (input.kategori) { data.kategoriId = input.kategori.id; data.kategoriTitle = input.kategori.title; }
    if (input.journalistId) data.journalistId = input.journalistId;
    if (input.journalistName?.trim()) data.journalistName = input.journalistName.trim().slice(0, 80);
    if (input.change) { data.targetId = input.change.targetId; data.targetTitle = input.change.targetTitle; data.targetSlug = input.change.targetSlug; }
    if (input.photoUri) data.mainImagePath = await uploadNewsPhoto(uid, input.photoUri);
    else if (input.mainImageRef) data.mainImageRef = input.mainImageRef;
    await addDoc(collection(db, "newsSubmissions"), data);
}

/** Change a suggestion that is still waiting. A new cover replaces (and deletes) the old one. */
export async function updateNewsSubmission(uid: string, current: Pick<NewsSubmission, "id" | "mainImagePath">, input: Omit<NewsInput, "change">) {
    const data: Record<string, unknown> = {
        title: input.title.trim(),
        excerpt: input.excerpt.trim(),
        body: input.body,
        kategoriId: input.kategori ? input.kategori.id : deleteField(),
        kategoriTitle: input.kategori ? input.kategori.title : deleteField(),
        journalistId: input.journalistId ? input.journalistId : deleteField(),
        journalistName: input.journalistName?.trim() ? input.journalistName.trim().slice(0, 80) : deleteField(),
    };
    let old: string | undefined;
    if (input.photoUri) {
        data.mainImagePath = await uploadNewsPhoto(uid, input.photoUri);
        old = current.mainImagePath;
    }
    await updateDoc(doc(db, "newsSubmissions", current.id), data);
    if (old) await deleteObject(ref(storage, old)).catch(() => undefined);
}

export async function getNewsSubmission(id: string): Promise<NewsSubmission | null> {
    const snap = await getDoc(doc(db, "newsSubmissions", id));
    return snap.exists() ? fromDoc(snap) : null;
}

/** Withdraw one of your own waiting suggestions (and its photos). */
export async function deleteNewsSubmission(s: Pick<NewsSubmission, "id" | "mainImagePath" | "body">) {
    await deleteDoc(doc(db, "newsSubmissions", s.id));
    const paths = [s.mainImagePath, ...(s.body ?? []).flatMap((b: any) => [b?.imagePath, b?.videoPath, ...(b?.items ?? []).map((i: any) => i?.videoPath)])].filter((p): p is string => typeof p === "string");
    await Promise.all(paths.map((p) => deleteObject(ref(storage, p)).catch(() => undefined)));
}

/** Suggest that an article is removed. An admin has to approve it. */
export async function submitNewsDeletion(uid: string, name: string | null | undefined, target: { id: string; title: string; slug: string }, photoURL?: string | null) {
    const data: Record<string, unknown> = {
        kind: "delete",
        title: target.title.slice(0, 150),
        targetId: target.id.replace(/^drafts\./, ""),
        targetTitle: target.title.slice(0, 150),
        targetSlug: target.slug,
        submittedBy: uid,
        submitterName: (name ?? "").trim().slice(0, 80),
        status: "pending",
        createdAt: serverTimestamp(),
    };
    if (photoURL) data.submitterPhoto = photoURL;
    await addDoc(collection(db, "newsSubmissions"), data);
}

/** The signed-in user's own suggestions that are still waiting. */
export function useMyPendingNews() {
    const { user } = useAuth();
    const uid = user?.uid;
    const [items, setItems] = useState<NewsSubmission[]>([]);
    useEffect(() => {
        if (!uid) { setItems([]); return; }
        return onSnapshot(
            query(collection(db, "newsSubmissions"), where("submittedBy", "==", uid)),
            (snap) => setItems(snap.docs.map(fromDoc).filter((r) => r.status === "pending").sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))),
            () => setItems([]),
        );
    }, [uid]);
    return items;
}

/** The suggestions waiting for approval, oldest first. Admins only. */
export function usePendingNews(enabled: boolean) {
    const [items, setItems] = useState<NewsSubmission[] | null>(null);
    useEffect(() => {
        if (!enabled) { setItems(null); return; }
        return onSnapshot(
            query(collection(db, "newsSubmissions"), where("status", "==", "pending")),
            (snap) => setItems(snap.docs.map(fromDoc).sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0))),
            () => setItems([]),
        );
    }, [enabled]);
    return items;
}

/** Everything an admin has approved or rejected, newest first. Admins only. */
export function useHandledNews(enabled: boolean) {
    const [items, setItems] = useState<NewsSubmission[] | null>(null);
    useEffect(() => {
        if (!enabled) { setItems(null); return; }
        return onSnapshot(
            query(collection(db, "newsSubmissions"), where("status", "in", ["approved", "rejected"])),
            (snap) => setItems(snap.docs.map(fromDoc).sort((a, b) => (b.reviewedAt?.getTime() ?? 0) - (a.reviewedAt?.getTime() ?? 0))),
            () => setItems([]),
        );
    }, [enabled]);
    return items;
}

type Edits = { title?: string; excerpt?: string; kategoriId?: string; journalistId?: string; body?: any[] };
const review = (payload: { id: string; action: "approve" | "reject"; edits?: Edits }) => callFunction<{ status: string; slug?: string }>("reviewNewsSubmission", payload);
export const approveNews = (id: string, edits?: Edits) => review({ id, action: "approve", edits });
export const rejectNews = (id: string) => review({ id, action: "reject" });

/** Admins only: delete an article right away. */
export const deleteNewsNow = (id: string, title: string) => callFunction<{ status: string }>("deleteNewsAsAdmin", { id, title });

const KATEGORIER = groq`*[_type == "kategori"] | order(title asc){ _id, title }`;
const JOURNALISTER = groq`*[_type == "journalist"] | order(name asc){ _id, name }`;
export type Kategori = { _id: string; title: string };
export type Journalist = { _id: string; name: string };

export const fetchKategorier = () => sanityClient.fetch<Kategori[]>(KATEGORIER);
export const fetchJournalister = () => sanityClient.fetch<Journalist[]>(JOURNALISTER);
