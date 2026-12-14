// lib/localPlaces.ts
import { db, auth, storage } from "@/lib/firebaseClient";
import {
  collection,
  addDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  type Unsubscribe,
  type DocumentData,
  type Timestamp,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";

export type LocalPlace = {
  id: string;
  navn: string;
  beskrivelse: string;
  lat: number;
  lng: number;
  eierId: string;
  eierNavn: string;
  opprettet?: Date;
};

export type NewLocalPlaceInput = {
  navn: string;
  beskrivelse: string;
  lat: number;
  lng: number;
};

const COLLECTION_NAME = "stedsnavn";

function mapPlaceDoc(d: { id: string; data: () => DocumentData }): LocalPlace {
  const v = d.data();
  const opprettet = (v.opprettet as Timestamp | undefined)?.toDate();

  return {
    id: d.id,
    navn: v.navn as string,
    beskrivelse: v.beskrivelse as string,
    lat: v.lat as number,
    lng: v.lng as number,
    eierId: v.eierId as string,
    eierNavn: (v.eierNavn as string) ?? "Ukjent",
    opprettet,
  };
}

export function subscribeLocalPlaces(
  cb: (rows: LocalPlace[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy("opprettet", "desc"),
  );
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => mapPlaceDoc(d)));
  });
}

export async function createLocalPlace(
  input: NewLocalPlaceInput,
): Promise<void> {
  const bruker = auth.currentUser;
  if (!bruker) {
    throw new Error("Du må være innlogget for å legge til et stedsnavn.");
  }

  await addDoc(collection(db, COLLECTION_NAME), {
    navn: input.navn,
    beskrivelse: input.beskrivelse,
    lat: input.lat,
    lng: input.lng,
    eierId: bruker.uid,
    eierNavn: bruker.displayName ?? "Ukjent",
    opprettet: serverTimestamp(),
  });
}

export type UpdateLocalPlaceInput = {
  id: string;
  navn: string;
  beskrivelse: string;
  lat: number;
  lng: number;
};

export async function updateLocalPlace(
  input: UpdateLocalPlaceInput,
): Promise<void> {
  const bruker = auth.currentUser;
  if (!bruker) {
    throw new Error("Du må være innlogget for å redigere et stedsnavn.");
  }

  const refDoc = doc(db, COLLECTION_NAME, input.id);

  await updateDoc(refDoc, {
    navn: input.navn,
    beskrivelse: input.beskrivelse,
    lat: input.lat,
    lng: input.lng,
  });
}

export async function deleteLocalPlace(id: string): Promise<void> {
  const bruker = auth.currentUser;
  if (!bruker) {
    throw new Error("Du må være innlogget for å slette et stedsnavn.");
  }

  const refDoc = doc(db, COLLECTION_NAME, id);
  await deleteDoc(refDoc);
}
