// lib/history.ts
import { db, storage, auth } from "@/lib/firebaseClient";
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
  deleteDoc,
  updateDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export type HistoryCategory =
  | "SKAGEN"
  | "YTRE_MELOY"
  | "FAGERVIK"
  | "ROSHAGEN"
  | "MELOYGARDEN"
  | "MELOYSJOEN"
  | "NORDMARKA"
  | "VIKA"
  | "MELOYSUND"
  | "VERRET"
  | "FJELLET"
  | "ANNET";

export const historyCategoryLabel: Record<HistoryCategory, string> = {
  SKAGEN: "Skagen",
  YTRE_MELOY: "Ytre Meløy",
  FAGERVIK: "Fagervik",
  ROSHAGEN: "Røshagen",
  MELOYGARDEN: "Meløygården",
  MELOYSJOEN: "Meløysjøen",
  NORDMARKA: "Nordmarka",
  VIKA: "Vika",
  MELOYSUND: "Meløysund",
  VERRET: "Værret",
  FJELLET: "Fjellet",
  ANNET: "Annet",
};

export const historyCategories: HistoryCategory[] = [
  "SKAGEN",
  "YTRE_MELOY",
  "FAGERVIK",
  "ROSHAGEN",
  "MELOYGARDEN",
  "MELOYSJOEN",
  "NORDMARKA",
  "VIKA",
  "MELOYSUND",
  "VERRET",
  "FJELLET",
  "ANNET",
];

export type HistoryEntry = {
  id: string;
  tittel: string;
  beskrivelse: string;
  dato: string; // "YYYY-MM-DD"
  kategori: HistoryCategory;
  bildeUrls: string[];
  eierId: string;
  eierNavn: string;
  eierPhotoUrl?: string | null;
  opprettet?: Date;
};

export type NewHistoryEntryInput = {
  tittel: string;
  beskrivelse: string;
  dato: string; // "YYYY-MM-DD"
  kategori: HistoryCategory;
  bilder: File[]; // 0–3
};

export type UpdateHistoryEntryInput = {
  id: string;
  tittel: string;
  beskrivelse: string;
  dato: string;
  kategori: HistoryCategory;
  newImages?: File[]; // 🔹 valgfritt – hvis satt, erstatter vi bildene
};

export async function updateHistoryEntry(
  input: UpdateHistoryEntryInput,
): Promise<void> {
  const bruker = auth.currentUser;
  if (!bruker) {
    throw new Error(
      "Du må være innlogget for å redigere et historisk innlegg.",
    );
  }

  const refDoc = doc(db, "historie", input.id);

  let updateData: any = {
    tittel: input.tittel,
    beskrivelse: input.beskrivelse,
    dato: input.dato,
    kategori: input.kategori,
  };

  // Hvis bruker har valgt nye bilder → last opp og erstatt
  if (input.newImages && input.newImages.length > 0) {
    const files = input.newImages
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, 3);

    const bildeUrls =
      files.length > 0 ? await uploadHistoryImages(bruker.uid, files) : [];

    updateData.bildeUrls = bildeUrls;
  }

  await updateDoc(refDoc, updateData);
}

export async function deleteHistoryEntry(id: string): Promise<void> {
  const bruker = auth.currentUser;
  if (!bruker) {
    throw new Error("Du må være innlogget for å slette et historisk innlegg.");
  }

  const refDoc = doc(db, "historie", id);
  await deleteDoc(refDoc);
}

const COLLECTION_NAME = "historie";

function mapHistoryDoc(d: {
  id: string;
  data: () => DocumentData;
}): HistoryEntry {
  const v = d.data();
  const opprettet = (v.opprettet as Timestamp | undefined)?.toDate();

  return {
    id: d.id,
    tittel: v.tittel as string,
    beskrivelse: v.beskrivelse as string,
    dato: v.dato as string,
    kategori: v.kategori as HistoryCategory,
    bildeUrls: (v.bildeUrls as string[] | undefined) ?? [],
    eierId: v.eierId as string,
    eierNavn: (v.eierNavn as string) ?? "Ukjent",
    eierPhotoUrl: (v.eierPhotoUrl as string | null | undefined) ?? null,
    opprettet,
  };
}

export function subscribeHistoryEntries(
  cb: (items: HistoryEntry[]) => void,
): Unsubscribe {
  const q = query(collection(db, COLLECTION_NAME), orderBy("dato", "desc"));

  return onSnapshot(q, (snap) => {
    const rows: HistoryEntry[] = snap.docs.map((d) => mapHistoryDoc(d));
    cb(rows);
  });
}

async function uploadHistoryImages(
  uid: string,
  files: File[],
): Promise<string[]> {
  const urls: string[] = [];

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const safeName = file.name.replace(/\s+/g, "_");
    const imageRef = ref(
      storage,
      `historie/${uid}/${Date.now().toString()}_${i}_${safeName}`,
    );
    const snap = await uploadBytes(imageRef, file);
    const url = await getDownloadURL(snap.ref);
    urls.push(url);
  }

  return urls;
}

export async function createHistoryEntry(
  input: NewHistoryEntryInput,
): Promise<void> {
  const bruker = auth.currentUser;
  if (!bruker) {
    throw new Error(
      "Du må være innlogget for å legge til et historisk innlegg.",
    );
  }

  // Begrens til maks 3 bilder, og bare faktisk image/*
  const imageFiles = input.bilder
    .filter((f) => f.type.startsWith("image/"))
    .slice(0, 3);

  const bildeUrls =
    imageFiles.length > 0
      ? await uploadHistoryImages(bruker.uid, imageFiles)
      : [];

  await addDoc(collection(db, COLLECTION_NAME), {
    tittel: input.tittel,
    beskrivelse: input.beskrivelse,
    dato: input.dato, // "YYYY-MM-DD"
    kategori: input.kategori,
    bildeUrls,
    eierId: bruker.uid,
    eierNavn: bruker.displayName ?? "Ukjent",
    eierPhotoUrl: bruker.photoURL ?? null,
    opprettet: serverTimestamp(),
  });
}
