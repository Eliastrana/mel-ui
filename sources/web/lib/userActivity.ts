// lib/userActivity.ts
import { db } from "@/lib/firebaseClient";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  type Unsubscribe,
  type DocumentData,
  type Timestamp,
} from "firebase/firestore";

export type MyComment = {
  id: string;
  text: string;
  displayName: string;
  occurrenceId: string; // used to link back
  eventTitle?: string | null;
  createdAt?: Date;
};

export type MyRSVP = {
  id: string; // occId
  occurrenceId: string;
  eventTitle?: string | null;
  createdAt?: Date;
};

export type MySeenNews = {
  id: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  seenAt?: Date;
};

export type MySeenEvent = {
  id: string;
  occurrenceId: string;
  eventId: string;
  date: string;
  title: string;
  description?: string | null;
  location?: string | null;
  occurrenceDate?: Date;
  seenAt?: Date;
};

// 👇 NY: Reaksjoner per bruker (mirror i users/{uid}/reactions)
export type MyReaction = {
  id: string; // dokument-id i users/{uid}/reactions (kan være f.eks. `${occurrenceId}_${reactionId}`)
  occurrenceId: string; // hva brukeren reagerte på (samme format som i Comments / Reactions: "nyhet_slug", "eventId_YYYY-MM-DD", osv.)
  reactionId: string; // f.eks. "like", "love", "wow" osv.
  createdAt?: Date;
};

export function subscribeMyComments(
  uid: string,
  cb: (rows: MyComment[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, "users", uid, "comments"),
    orderBy("createdAt", "desc"),
  );
  return onSnapshot(q, (snap) =>
    cb(
      snap.docs.map((d) => {
        const v = d.data() as DocumentData;
        return {
          id: d.id,
          text: v.text as string,
          displayName: (v.displayName as string) ?? "Ukjent",
          occurrenceId: v.occurrenceId as string,
          eventTitle: (v.eventTitle as string | null) ?? null,
          createdAt: (v.createdAt as Timestamp | undefined)?.toDate(),
        };
      }),
    ),
  );
}

export function subscribeMyRSVPs(
  uid: string,
  cb: (rows: MyRSVP[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, "users", uid, "rsvps"),
    orderBy("createdAt", "desc"),
  );
  return onSnapshot(q, (snap) =>
    cb(
      snap.docs.map((d) => {
        const v = d.data() as DocumentData;
        return {
          id: d.id, // occId
          occurrenceId: v.occurrenceId as string,
          eventTitle: (v.eventTitle as string | null) ?? null,
          createdAt: (v.createdAt as Timestamp | undefined)?.toDate(),
        };
      }),
    ),
  );
}

export function subscribeMySeenNews(
  uid: string,
  cb: (rows: MySeenNews[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, "users", uid, "seenNews"),
    orderBy("seenAt", "desc"),
  );
  return onSnapshot(q, (snap) =>
    cb(
      snap.docs.map((d) => {
        const v = d.data() as DocumentData;
        return {
          id: d.id,
          slug: (v.slug as string) ?? d.id,
          title: (v.title as string) ?? "Nyhet",
          excerpt: (v.excerpt as string | null) ?? null,
          seenAt: (v.seenAt as Timestamp | undefined)?.toDate(),
        };
      }),
    ),
  );
}

export function subscribeMySeenEvents(
  uid: string,
  cb: (rows: MySeenEvent[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, "users", uid, "seenEvents"),
    orderBy("seenAt", "desc"),
  );
  return onSnapshot(q, (snap) =>
    cb(
      snap.docs.map((d) => {
        const v = d.data() as DocumentData;
        return {
          id: d.id,
          occurrenceId: (v.occurrenceId as string) ?? d.id,
          eventId: (v.eventId as string) ?? "",
          date: (v.date as string) ?? "",
          title: (v.title as string) ?? "Arrangement",
          description: (v.description as string | null) ?? null,
          location: (v.location as string | null) ?? null,
          occurrenceDate:
            (v.occurrenceDate as Timestamp | undefined)?.toDate?.() ??
            (typeof v.occurrenceDate === "string"
              ? new Date(v.occurrenceDate)
              : undefined),
          seenAt: (v.seenAt as Timestamp | undefined)?.toDate(),
        };
      }),
    ),
  );
}

// 👇 NY: alle reaksjoner denne brukeren har gjort (for achievements)
export function subscribeMyReactions(
  uid: string,
  cb: (rows: MyReaction[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, "users", uid, "reactions"),
    orderBy("createdAt", "desc"),
  );

  return onSnapshot(q, (snap) =>
    cb(
      snap.docs.map((d) => {
        const v = d.data() as DocumentData;
        return {
          id: d.id,
          occurrenceId: v.occurrenceId as string,
          reactionId: v.reactionId as string,
          createdAt: (v.createdAt as Timestamp | undefined)?.toDate(),
        };
      }),
    ),
  );
}
