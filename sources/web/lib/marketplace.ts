// lib/marketplace.ts
import { db, storage, auth } from "@/lib/firebaseClient";
import {
  collection,
  addDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  doc,
  where,
  deleteDoc,
  updateDoc,
  type Unsubscribe,
  type DocumentData,
  type Timestamp,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export type ListingType =
  | "GI_BORT"
  | "SELGE"
  | "ONSKES_KJOPT"
  | "TILBYR_HJELP"
  | "TRENGER_HJELP";

export type ListingCategory =
  | "MOBLER"
  | "ELEKTRONIKK"
  | "KLAER"
  | "SPORT"
  | "HOBBY"
  | "ASSISTANSE"
  | "ANNET";

export type Listing = {
  id: string;
  tittel: string;
  beskrivelse: string;
  pris?: number | null;
  type: ListingType;
  kategori: ListingCategory;
  bildeUrl: string;
  eierId: string;
  eierNavn: string;
  eierPhotoUrl?: string | null;
  telefon?: string | null;
  opprettet?: Date;
};

export type NewListingInput = {
  tittel: string;
  beskrivelse: string;
  pris?: number | null;
  type: ListingType;
  kategori: ListingCategory;
  bildeFil: File;
  telefon?: string | null;
};

export type UpdateListingInput = {
  id: string;
  tittel: string;
  beskrivelse: string;
  pris: number | null;
  type: ListingType;
  kategori: ListingCategory;
  telefon?: string | null; // 🆕
};

const COLLECTION_NAME = "annonser";

export const listingTypeLabel: Record<ListingType, string> = {
  GI_BORT: "Gi bort",
  SELGE: "Til salgs",
  ONSKES_KJOPT: "Ønskes kjøpt",
  TILBYR_HJELP: "Tilbyr hjelp",
  TRENGER_HJELP: "Trenger hjelp",
};

export const listingCategoryLabel: Record<ListingCategory, string> = {
  MOBLER: "Møbler",
  ELEKTRONIKK: "Elektronikk",
  KLAER: "Klær & sko",
  SPORT: "Sport og friluft",
  HOBBY: "Hobby, spill og samler",
  ASSISTANSE: "Assistanse",
  ANNET: "Annet",
};

export const listingTypes: ListingType[] = [
  "GI_BORT",
  "SELGE",
  "ONSKES_KJOPT",
  "TILBYR_HJELP",
  "TRENGER_HJELP",
];

export const listingCategories: ListingCategory[] = [
  "MOBLER",
  "ELEKTRONIKK",
  "KLAER",
  "SPORT",
  "HOBBY",
  "ASSISTANSE",
  "ANNET",
];

function mapListingDoc(d: { id: string; data: () => DocumentData }): Listing {
  const v = d.data();
  const opprettet = (v.opprettet as Timestamp | undefined)?.toDate();

  return {
    id: d.id,
    tittel: v.tittel as string,
    beskrivelse: v.beskrivelse as string,
    pris: typeof v.pris === "number" ? v.pris : null,
    type: v.type as ListingType,
    kategori: v.kategori as ListingCategory,
    bildeUrl: v.bildeUrl as string,
    eierId: v.eierId as string,
    eierNavn: (v.eierNavn as string) ?? "Ukjent",
    eierPhotoUrl: (v.eierPhotoUrl as string | null | undefined) ?? null,
    telefon: (v.telefon as string | null | undefined) ?? null,
    opprettet,
  };
}

export function subscribeListings(
  cb: (annonser: Listing[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy("opprettet", "desc"),
  );

  return onSnapshot(q, (snap) => {
    const rows: Listing[] = snap.docs.map((d) => mapListingDoc(d));
    cb(rows);
  });
}

export function subscribeListing(
  annonseId: string,
  cb: (annonse: Listing | null) => void,
): Unsubscribe {
  const refDoc = doc(db, COLLECTION_NAME, annonseId);

  return onSnapshot(refDoc, (snap) => {
    if (!snap.exists()) {
      cb(null);
      return;
    }

    const listing = mapListingDoc(snap);
    cb(listing);
  });
}

async function uploadListingImage(uid: string, file: File): Promise<string> {
  const safeName = file.name.replace(/\s+/g, "_");
  const imageRef = ref(
    storage,
    `annonser/${uid}/${Date.now().toString()}_${safeName}`,
  );
  const snapshot = await uploadBytes(imageRef, file);
  const downloadUrl = await getDownloadURL(snapshot.ref);
  return downloadUrl;
}

export async function createListing(input: NewListingInput): Promise<void> {
  const bruker = auth.currentUser;

  if (!bruker) {
    throw new Error("Du må være innlogget for å opprette en annonse.");
  }

  const bildeUrl = await uploadListingImage(bruker.uid, input.bildeFil);

  const telefonTrimmet = input.telefon?.trim() ?? "";
  const telefonVerdi = telefonTrimmet.length > 0 ? telefonTrimmet : null;

  await addDoc(collection(db, COLLECTION_NAME), {
    tittel: input.tittel,
    beskrivelse: input.beskrivelse,
    pris: input.pris ?? null,
    type: input.type,
    kategori: input.kategori,
    bildeUrl,
    eierId: bruker.uid,
    eierNavn: bruker.displayName ?? "Ukjent",
    eierPhotoUrl: bruker.photoURL ?? null,
    telefon: telefonVerdi,
    opprettet: serverTimestamp(),
  });
}

export function subscribeMyListings(
  uid: string,
  cb: (annonser: Listing[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION_NAME),
    where("eierId", "==", uid),
    orderBy("opprettet", "desc"),
  );

  return onSnapshot(q, (snap) => {
    const rows: Listing[] = snap.docs.map((d) => mapListingDoc(d));
    cb(rows);
  });
}

export async function updateListing(input: UpdateListingInput): Promise<void> {
  const bruker = auth.currentUser;

  if (!bruker) {
    throw new Error("Du må være innlogget for å oppdatere en annonse.");
  }

  const refDoc = doc(db, COLLECTION_NAME, input.id);

  const telefonTrimmet = input.telefon?.trim() ?? "";
  const telefonVerdi = telefonTrimmet.length > 0 ? telefonTrimmet : null;

  await updateDoc(refDoc, {
    tittel: input.tittel,
    beskrivelse: input.beskrivelse,
    pris: input.pris,
    type: input.type,
    kategori: input.kategori,
    telefon: telefonVerdi,
  });
}

export async function deleteListing(id: string): Promise<void> {
  const bruker = auth.currentUser;

  if (!bruker) {
    throw new Error("Du må være innlogget for å slette en annonse.");
  }

  const refDoc = doc(db, COLLECTION_NAME, id);
  await deleteDoc(refDoc);
}
