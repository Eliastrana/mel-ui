import { db, auth } from "@/lib/firebaseClient";
import {
    collection,
    getDoc,
    writeBatch,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    doc,
    where,
    type Unsubscribe,
    type DocumentData,
    type Timestamp,
} from "firebase/firestore";
import type { CarpoolPlace } from "@/lib/carpool";

export type CarpoolNeed = {
    id: string;
    from: CarpoolPlace;
    to: CarpoolPlace;
    date: string; // YYYY-MM-DD
    time: string; // HH:MM
    seatsNeeded: number;
    note?: string | null;
    ownerId: string;
    ownerName: string;
    ownerPhotoUrl?: string | null;
    createdAt?: Date;
    expiresAt?: Date;
    phoneNumber?: string | null;
};

export type NewCarpoolNeedInput = {
    from: CarpoolPlace;
    to: CarpoolPlace;
    date: string;
    time: string;
    seatsNeeded: number;
    note?: string;
    phoneNumber?: string | null;
};

const COLLECTION_NAME = "carpoolNeeds";

function mapNeedDoc(d: { id: string; data: () => DocumentData }): CarpoolNeed {
    const v = d.data();
    const createdAt = (v.createdAt as Timestamp | undefined)?.toDate();
    const expiresAt = (v.expiresAt as Timestamp | undefined)?.toDate();

    return {
        id: d.id,
        from: v.from as CarpoolPlace,
        to: v.to as CarpoolPlace,
        date: v.date as string,
        time: v.time as string,
        seatsNeeded: typeof v.seatsNeeded === "number" ? v.seatsNeeded : 1,
        note: (v.note as string | null | undefined) ?? null,
        ownerId: v.ownerId as string,
        ownerName: (v.ownerName as string) ?? "Ukjent",
        ownerPhotoUrl: (v.ownerPhotoUrl as string | null | undefined) ?? null,
        createdAt,
        expiresAt,
        phoneNumber: null,
    };
}

function buildExpiresAt(date: string, time: string): Date {
    return new Date(`${date}T${time || "00:00"}:00`);
}

export function subscribeCarpoolNeeds(cb: (needs: CarpoolNeed[]) => void): Unsubscribe {
    const now = new Date();

    const q = query(
        collection(db, COLLECTION_NAME),
        where("expiresAt", ">=", now),
        orderBy("expiresAt", "asc")
    );

    let generation = 0;
    const stop = onSnapshot(q, (snap) => {
      const current = ++generation;
      const rows = snap.docs.map(mapNeedDoc);
      cb(rows);
      if (!auth.currentUser) return;
      void Promise.all(snap.docs.slice(0, 40).map(async (item, index) => {
        const contact = await getDoc(doc(item.ref, "contact", "phone")).catch(() => null);
        const number = contact?.data()?.number;
        if (typeof number === "string") rows[index] = { ...rows[index], phoneNumber: number };
      })).then(() => { if (current === generation) cb([...rows]); });
    });
    return () => { generation++; stop(); };
}

export async function createCarpoolNeed(input: NewCarpoolNeedInput): Promise<void> {
    const bruker = auth.currentUser;
    if (!bruker) throw new Error("Du må være innlogget for å be om skyss.");

    const expiresAt = buildExpiresAt(input.date, input.time);

    const need = doc(collection(db, COLLECTION_NAME));
    const batch = writeBatch(db);
    batch.set(need, {
        from: input.from,
        to: input.to,
        date: input.date,
        time: input.time,
        seatsNeeded: input.seatsNeeded,
        note: input.note?.trim() || null,
        ownerId: bruker.uid,
        ownerName: bruker.displayName ?? "Ukjent",
        ownerPhotoUrl: bruker.photoURL ?? null,
        createdAt: serverTimestamp(),
        expiresAt,
    });
    const phone = input.phoneNumber?.trim().slice(0, 50);
    if (phone) batch.set(doc(need, "contact", "phone"), { number: phone });
    await batch.commit();
}

export async function deleteCarpoolNeed(id: string): Promise<void> {
    const bruker = auth.currentUser;
    if (!bruker) throw new Error("Du må være innlogget for å slette en forespørsel.");

    const refDoc = doc(db, COLLECTION_NAME, id);
    const batch = writeBatch(db);
    batch.delete(doc(refDoc, "contact", "phone"));
    batch.delete(refDoc);
    await batch.commit();
}
