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

export type ReactionDoc = {
  id: string;
  emoji: string; // her bruker vi bildefil-sti (f.eks. "/reactions/hjerte.png")
  users: string[]; // liste med uid-er som har valgt denne reaksjonen
};

export type MyReaction = {
  id: string; // docId i users/{uid}/reactions
  occurrenceId: string;
  reactionId: string;
  emoji: string;
  createdAt?: Date;
};

/**
 * Lytt på alle reaksjoner for en gitt occurrenceId (nyhetsartikkel, event osv.)
 * Leser fra:
 *   /events/{occurrenceId}/reactions/{reactionId}
 */
export function subscribeReactions(
  occurrenceId: string,
  cb: (rows: ReactionDoc[]) => void,
): Unsubscribe {
  const q = query(collection(db, "events", occurrenceId, "reactions"));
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

/**
 * Lytt på brukerens egne reaksjoner (brukes til achievements).
 * Leser fra:
 *   /users/{uid}/reactions/{someId}
 */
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

/**
 * Toggle en reaksjon for en bruker:
 *  - Oppdaterer /events/{occurrenceId}/reactions/{reactionId}
 *  - Speiler til /users/{uid}/reactions/{occurrenceId_reactionId}
 */
export async function toggleReaction(
  occurrenceId: string,
  reactionId: string,
  emoji: string,
  uid: string,
) {
  const eventReactionRef = doc(
    db,
    "events",
    occurrenceId,
    "reactions",
    reactionId,
  );

  // Doc-id i bruker-speilet: én per (occurrence, reaction-type)
  const userReactionId = `${occurrenceId}_${reactionId}`;
  const userReactionRef = doc(db, "users", uid, "reactions", userReactionId);

  // 1) Bruk en transaction for å oppdatere hoved-dokumentet på eventet
  const nowActive = await runTransaction(db, async (tx) => {
    const snap = await tx.get(eventReactionRef);
    const data = snap.data() as DocumentData | undefined;

    const existingUsers: string[] = Array.isArray(data?.users)
      ? (data!.users as string[])
      : [];
    const hasUser = existingUsers.includes(uid);

    let newUsers: string[];
    if (hasUser) {
      // Fjern bruker → skrur av reaksjonen
      newUsers = existingUsers.filter((u) => u !== uid);
    } else {
      // Legg til bruker → skrur på reaksjonen
      newUsers = [...existingUsers, uid];
    }

    const payload = {
      emoji,
      users: newUsers,
    };

    if (snap.exists()) {
      tx.update(eventReactionRef, payload);
    } else {
      tx.set(eventReactionRef, payload);
    }

    // returner "aktiv nå?" (etter toggling)
    return !hasUser;
  });

  // 2) Speil til /users/{uid}/reactions
  if (nowActive) {
    // Brukeren har denne reaksjonen aktiv → lagre/oppdater mirror-doc
    await setDoc(
      userReactionRef,
      {
        occurrenceId,
        reactionId,
        emoji,
        createdAt: serverTimestamp(),
      },
      { merge: true },
    );
  } else {
    // Brukeren skrudde av reaksjonen → fjern mirror-doc
    await deleteDoc(userReactionRef).catch(() => {
      // ignorer hvis den allerede er borte
    });
  }
}
