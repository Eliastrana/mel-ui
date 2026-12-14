// lib/comments.ts
import { db } from "@/lib/firebaseClient";
import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
} from "firebase/firestore";

const safe = (s: string) => s.replaceAll("/", "_");

export type NewComment = {
  text: string;
  userId: string;
  displayName: string;
  photoURL?: string | null;
  eventTitle?: string | null;
};

export type CommentDoc = {
  id: string;
  text: string;
  displayName: string;
  userId: string;
  photoURL?: string | null;
  createdAt?: Date;
};

export async function addComment(occurrenceId: string, data: NewComment) {
  const occId = safe(occurrenceId);
  const batch = writeBatch(db);

  // Create an id once and reuse it in both locations
  const eventRef = doc(collection(db, "events", occId, "comments"));
  const commentId = eventRef.id;

  // Public thread
  batch.set(eventRef, {
    ...data,
    createdAt: serverTimestamp(),
  });

  // User mirror (doc id = same commentId)
  const userRef = doc(db, "users", data.userId, "comments", commentId);
  batch.set(userRef, {
    occurrenceId: occId,
    text: data.text,
    displayName: data.displayName,
    userId: data.userId,
    photoURL: data.photoURL ?? null,
    eventTitle: data.eventTitle ?? null,
    createdAt: serverTimestamp(),
  });

  await batch.commit();

  return { commentId }; // if you want to use it immediately
}

export function subscribeComments(
  occurrenceId: string,
  cb: (rows: CommentDoc[]) => void,
) {
  const q = query(
    collection(db, "events", safe(occurrenceId), "comments"),
    orderBy("createdAt", "desc"),
  );

  return onSnapshot(q, (snap) => {
    cb(
      snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          text: v.text,
          displayName: v.displayName,
          userId: v.userId,
          photoURL: v.photoURL ?? null,
          createdAt: v.createdAt?.toDate?.(),
        };
      }),
    );
  });
}

export async function deleteComment(
  occurrenceId: string,
  userId: string,
  commentId: string,
) {
  const occId = safe(occurrenceId);
  const batch = writeBatch(db);

  // Delete from public thread
  batch.delete(doc(db, "events", occId, "comments", commentId));
  // Delete from user mirror
  batch.delete(doc(db, "users", userId, "comments", commentId));

  await batch.commit();
}
