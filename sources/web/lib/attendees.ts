// lib/attendees.ts
import { db } from "@/lib/firebaseClient";
import {
  collection,
  getDocs,
  orderBy,
  limit,
  query,
  startAfter,
  DocumentSnapshot,
  getCountFromServer,
} from "firebase/firestore";

const safe = (s: string) => s.replaceAll("/", "_");

export type Attendee = {
  id: string; // uid
  displayName: string;
  email?: string;
  photoURL?: string | null;
  createdAt?: Date;
};

export async function fetchAttendeesPage(
  occurrenceId: string,
  pageSize = 5,
  cursor?: DocumentSnapshot,
) {
  const ref = collection(db, "events", safe(occurrenceId), "rsvps");
  const q = cursor
    ? query(
        ref,
        orderBy("createdAt", "desc"),
        startAfter(cursor),
        limit(pageSize + 1),
      )
    : query(ref, orderBy("createdAt", "desc"), limit(pageSize + 1));

  const snap = await getDocs(q);
  const visibleDocs =
    snap.docs.length > pageSize ? snap.docs.slice(0, pageSize) : snap.docs;

  const items: Attendee[] = visibleDocs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      displayName: v.displayName ?? "Ukjent",
      email: v.email ?? "",
      photoURL: v.photoURL ?? null,
      createdAt: v.createdAt?.toDate?.(),
    };
  });

  const nextCursor =
    snap.docs.length > pageSize
      ? visibleDocs[visibleDocs.length - 1]
      : undefined;

  return { items, nextCursor };
}

export async function countAttendees(occurrenceId: string) {
  const ref = collection(db, "events", safe(occurrenceId), "rsvps");
  const agg = await getCountFromServer(ref);
  return agg.data().count;
}
