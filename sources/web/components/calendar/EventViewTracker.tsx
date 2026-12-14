"use client";

import { useEffect } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { markEventSeen } from "@/lib/eventViews";

type Props = {
  occurrenceId: string;
  eventId: string;
  date: string;
  title: string;
  description?: string | null;
  location?: string | null;
  occurrenceDate: string;
};

export default function EventViewTracker({
  occurrenceId,
  eventId,
  date,
  title,
  description = null,
  location = null,
  occurrenceDate,
}: Props) {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const key = `seen-event:${user.uid}:${occurrenceId}`;
    if (sessionStorage.getItem(key)) return;

    void markEventSeen(user.uid, {
      occurrenceId,
      eventId,
      date,
      title,
      description,
      location,
      occurrenceDate,
    })
      .then(() => {
        sessionStorage.setItem(key, "1");
      })
      .catch((error) => {
        console.error("Kunne ikke lagre sett arrangement:", error);
      });
  }, [date, description, eventId, location, occurrenceDate, occurrenceId, title, user]);

  return null;
}
