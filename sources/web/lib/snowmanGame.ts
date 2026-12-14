// lib/snowmanGame.ts
import { db } from "@/lib/firebaseClient";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  type Unsubscribe,
  type DocumentData,
  type Timestamp,
} from "firebase/firestore";

export type SnowmanScoreDoc = {
  bestScore: number; // beste runde (flest treff)
  lastScore: number; // siste runde
  displayName: string;
  photoURL?: string | null;
  updatedAt?: Date;
};

export function subscribeMySnowmanScore(
  uid: string,
  cb: (score: SnowmanScoreDoc | null) => void,
): Unsubscribe {
  const ref = doc(db, "snowmanScores", uid);
  return onSnapshot(ref, (snap) => {
    if (!snap.exists()) {
      cb(null);
      return;
    }
    const v = snap.data() as DocumentData;
    cb({
      bestScore: (v.bestScore as number) ?? 0,
      lastScore: (v.lastScore as number) ?? 0,
      displayName: (v.displayName as string) ?? "Ukjent",
      photoURL: (v.photoURL as string | null) ?? null,
      updatedAt: (v.updatedAt as Timestamp | undefined)?.toDate(),
    });
  });
}

export function subscribeTopSnowmanScores(
  maxResults: number,
  cb: (rows: SnowmanScoreDoc[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, "snowmanScores"),
    orderBy("bestScore", "desc"),
    orderBy("updatedAt", "asc"),
    limit(maxResults),
  );

  return onSnapshot(q, (snap) => {
    cb(
      snap.docs.map((d) => {
        const v = d.data() as DocumentData;
        return {
          bestScore: (v.bestScore as number) ?? 0,
          lastScore: (v.lastScore as number) ?? 0,
          displayName: (v.displayName as string) ?? "Ukjent",
          photoURL: (v.photoURL as string | null) ?? null,
          updatedAt: (v.updatedAt as Timestamp | undefined)?.toDate(),
        };
      }),
    );
  });
}

type SaveMeta = {
  displayName: string;
  photoURL: string | null;
};

/**
 * Lagre score for bruker.
 * Oppdaterer bestScore kun hvis ny score er høyere.
 */
export async function saveSnowmanScore(
  uid: string,
  score: number,
  meta: SaveMeta,
): Promise<void> {
  const ref = doc(db, "snowmanScores", uid);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);

    if (!snap.exists()) {
      // Første gang
      tx.set(ref, {
        bestScore: score,
        lastScore: score,
        displayName: meta.displayName,
        photoURL: meta.photoURL,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const v = snap.data() as any;
    const prevBest = typeof v.bestScore === "number" ? v.bestScore : 0;
    const newBest = score > prevBest ? score : prevBest;

    tx.update(ref, {
      bestScore: newBest,
      lastScore: score,
      displayName: meta.displayName ?? v.displayName ?? "Ukjent",
      photoURL: meta.photoURL ?? v.photoURL ?? null,
      updatedAt: serverTimestamp(),
    });
  });
}
