import { db } from "@/lib/firebaseClient";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";

type SeenEventPayload = {
  occurrenceId: string;
  eventId: string;
  date: string;
  title: string;
  description?: string | null;
  location?: string | null;
  occurrenceDate: string;
};

export async function markEventSeen(
  uid: string,
  {
    occurrenceId,
    eventId,
    date,
    title,
    description = null,
    location = null,
    occurrenceDate,
  }: SeenEventPayload,
) {
  const trimmedOccurrenceId = occurrenceId.trim();
  if (!uid || !trimmedOccurrenceId) return;

  await setDoc(
    doc(db, "users", uid, "seenEvents", trimmedOccurrenceId),
    {
      occurrenceId: trimmedOccurrenceId,
      eventId: eventId.trim(),
      date: date.trim(),
      title: title.trim() || "Arrangement",
      description: description?.trim() || null,
      location: location?.trim() || null,
      occurrenceDate,
      seenAt: serverTimestamp(),
    },
    { merge: true },
  );
}
