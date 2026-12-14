import { db, storage, auth } from "@/lib/firebaseClient";
import {
    collection,
    addDoc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    doc,
    updateDoc,
    arrayUnion,
    arrayRemove,
    where,
    deleteDoc,
    type Unsubscribe,
    type DocumentData,
    type Timestamp,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export type CarpoolPlace =
    | "Meløygården"
    | "Ytre Meløy"
    | "Skagen"
    | "Meløysund"
    | "Ørnes"
    | "Vassdalsvik"
    | "Glomfjord"
    | "Bodø";

export const CARPOOL_PLACES: CarpoolPlace[] = [
    "Meløygården",
    "Ytre Meløy",
    "Skagen",
    "Meløysund",
    "Ørnes",
    "Vassdalsvik",
    "Glomfjord",
    "Bodø",
];

export type CarpoolTrip = {
    id: string;
    from: CarpoolPlace;
    to: CarpoolPlace;
    date: string; // YYYY-MM-DD
    time: string; // HH:MM
    arrivalTime?: string | null; // HH:MM
    seats: number;
    note?: string | null;
    coverImageUrl: string;
    ownerId: string;
    ownerName: string;
    ownerPhotoUrl?: string | null;
    createdAt?: Date;
    expiresAt?: Date;
    joinedUserIds: string[];
};

const COLLECTION_NAME = "carpoolTrips";

function mapTripDoc(d: { id: string; data: () => DocumentData }): CarpoolTrip {
    const v = d.data();
    const createdAt = (v.createdAt as Timestamp | undefined)?.toDate();
    const expiresAt = (v.expiresAt as Timestamp | undefined)?.toDate();
    const arrivalTime = (v.arrivalTime as string | null | undefined) ?? null;

    return {
        id: d.id,
        from: v.from as CarpoolPlace,
        to: v.to as CarpoolPlace,
        date: v.date as string,
        time: v.time as string,
        arrivalTime,
        seats: typeof v.seats === "number" ? v.seats : 1,
        note: (v.note as string | null | undefined) ?? null,
        coverImageUrl: v.coverImageUrl as string,
        ownerId: v.ownerId as string,
        ownerName: (v.ownerName as string) ?? "Ukjent",
        ownerPhotoUrl: (v.ownerPhotoUrl as string | null | undefined) ?? null,
        createdAt,
        expiresAt,
        joinedUserIds: (v.joinedUserIds as string[] | undefined) ?? [],
    };
}

export function subscribeCarpoolTrips(cb: (trips: CarpoolTrip[]) => void): Unsubscribe {
    const now = new Date();

    const q = query(
        collection(db, COLLECTION_NAME),
        where("expiresAt", ">=", now),
        orderBy("expiresAt", "asc")
    );

    return onSnapshot(q, (snap) => {
        const rows: CarpoolTrip[] = snap.docs.map((d) => mapTripDoc(d));
        cb(rows);
    });
}

function buildExpiresAt(date: string, departureTime: string, arrivalTime?: string | null): Date {
    const t = arrivalTime && arrivalTime.length >= 4 ? arrivalTime : departureTime;
    return new Date(`${date}T${t}:00`);
}

function guessExt(uri: string) {
    const m = uri.toLowerCase().match(/\.(jpg|jpeg|png|webp|heic|heif)$/);
    return m?.[1] ?? "jpg";
}

async function uriToBlob(uri: string): Promise<Blob> {
    const res = await fetch(uri);
    return await res.blob();
}

async function uploadTripCoverImage(uid: string, uri: string): Promise<string> {
    const ext = guessExt(uri);
    const blob = await uriToBlob(uri);

    const imageRef = ref(storage, `carpoolTrips/${uid}/${Date.now()}_cover.${ext}`);
    const snapshot = await uploadBytes(imageRef, blob as any);
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return downloadUrl;
}

export async function createCarpoolTripsForDates(input: {
    from: CarpoolPlace;
    to: CarpoolPlace;
    dates: string[]; // ["YYYY-MM-DD", ...]
    time: string;
    arrivalTime: string;
    seats: number;
    note?: string;
    coverImageUri: string;
}): Promise<void> {
    const bruker = auth.currentUser;
    if (!bruker) throw new Error("Du må være innlogget for å opprette en tur.");

    // Upload cover once, reuse for all trips in batch
    const coverImageUrl = await uploadTripCoverImage(bruker.uid, input.coverImageUri);

    for (const d of input.dates) {
        const expiresAt = buildExpiresAt(d, input.time, input.arrivalTime);

        await addDoc(collection(db, COLLECTION_NAME), {
            from: input.from,
            to: input.to,
            date: d,
            time: input.time,
            arrivalTime: input.arrivalTime,
            seats: input.seats,
            note: input.note?.trim() || null,
            coverImageUrl,
            ownerId: bruker.uid,
            ownerName: bruker.displayName ?? "Ukjent",
            ownerPhotoUrl: bruker.photoURL ?? null,
            joinedUserIds: [],
            createdAt: serverTimestamp(),
            expiresAt,
        });
    }
}

export async function updateCarpoolTrip(input: {
    id: string;
    from: CarpoolPlace;
    to: CarpoolPlace;
    date: string;
    time: string;
    arrivalTime: string;
    seats: number;
    note?: string;
}): Promise<void> {
    const bruker = auth.currentUser;
    if (!bruker) throw new Error("Du må være innlogget for å oppdatere en tur.");

    const refDoc = doc(db, COLLECTION_NAME, input.id);
    const expiresAt = buildExpiresAt(input.date, input.time, input.arrivalTime);

    await updateDoc(refDoc, {
        from: input.from,
        to: input.to,
        date: input.date,
        time: input.time,
        arrivalTime: input.arrivalTime,
        seats: input.seats,
        note: input.note?.trim() || null,
        expiresAt,
    });
}

export async function deleteCarpoolTrip(id: string): Promise<void> {
    const bruker = auth.currentUser;
    if (!bruker) throw new Error("Du må være innlogget for å slette en tur.");

    const refDoc = doc(db, COLLECTION_NAME, id);
    await deleteDoc(refDoc);
}

export async function joinCarpoolTrip(tripId: string): Promise<void> {
    const bruker = auth.currentUser;
    if (!bruker) throw new Error("Du må være innlogget for å bli med på en tur.");

    const refDoc = doc(db, COLLECTION_NAME, tripId);
    await updateDoc(refDoc, { joinedUserIds: arrayUnion(bruker.uid) });
}

export async function leaveCarpoolTrip(tripId: string): Promise<void> {
    const bruker = auth.currentUser;
    if (!bruker) throw new Error("Du må være innlogget for å forlate en tur.");

    const refDoc = doc(db, COLLECTION_NAME, tripId);
    await updateDoc(refDoc, { joinedUserIds: arrayRemove(bruker.uid) });
}
