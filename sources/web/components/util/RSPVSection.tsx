"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { addRSVP, hasRSVP, removeRSVP } from "@/lib/rsvp";
import { Attendee, fetchAttendeesPage, countAttendees } from "@/lib/attendees";
import type { QueryDocumentSnapshot, DocumentData } from "firebase/firestore";
import Button from "@/design-system/ui/Button";

type PageCursor = QueryDocumentSnapshot<DocumentData> | null;

export default function RSVPSection({
                                      occurrenceId,
                                      eventTitle,
                                    }: {
  occurrenceId: string;
  eventTitle?: string | null;
}) {
  const { user, signInWithGoogle } = useAuth();

  const pageSize = 5;
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [cursor, setCursor] = useState<PageCursor>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rsvping, setRsvping] = useState(false);
  const [already, setAlready] = useState<boolean>(false);
  const [total, setTotal] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const [{ items, nextCursor }, totalCount] = await Promise.all([
          fetchAttendeesPage(occurrenceId, pageSize),
          countAttendees(occurrenceId),
        ]);
        if (!active) return;
        setAttendees(items);
        setCursor(nextCursor ?? null);
        setHasMore(totalCount > items.length);
        setTotal(totalCount);
      } catch {
        if (active) setErrorMsg("Kunne ikke laste påmeldte.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [occurrenceId]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!user) {
        setAlready(false);
        return;
      }
      try {
        const ok = await hasRSVP(occurrenceId, user.uid);
        if (active) setAlready(ok);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      active = false;
    };
  }, [occurrenceId, user]);

  const toggleRSVP = async () => {
    if (!user) return signInWithGoogle();

    setRsvping(true);
    setErrorMsg(null);

    try {
      if (already) {
        await removeRSVP(occurrenceId, user.uid);
        setAlready(false);
        setAttendees((prev) => prev.filter((a) => a.id !== user.uid));
        setTotal((t) => Math.max(0, (t ?? 1) - 1));
      } else {
        await addRSVP(occurrenceId, user.uid, {
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          eventTitle: eventTitle ?? null,
        });
        setAlready(true);
        setAttendees((prev) => [
          {
            id: user.uid,
            displayName: user.displayName ?? "Ukjent",
            email: user.email ?? "",
            photoURL: user.photoURL ?? null,
            createdAt: new Date(),
          },
          ...prev.filter((a) => a.id !== user.uid),
        ]);
        setTotal((t) => (t ?? 0) + 1);
      }
    } catch {
      setErrorMsg("Kunne ikke oppdatere påmelding.");
    } finally {
      setRsvping(false);
    }
  };

  const loadMore = async () => {
    if (!hasMore || !cursor) return;
    const { items, nextCursor } = await fetchAttendeesPage(
        occurrenceId,
        pageSize,
        cursor,
    );
    const shown = attendees.length + items.length;
    setAttendees((prev) => [...prev, ...items]);
    setCursor(nextCursor ?? null);
    setHasMore(items.length > 0 && shown < (total ?? 0));
  };

  const countLabel = useMemo(() => {
    if (total == null) return "";
    if (total === 0) return "Ingen påmeldte ennå";
    if (total === 1) return "1 påmeldt";
    return `${total} påmeldte`;
  }, [total]);

  const buttonLabel = rsvping
      ? "Oppdaterer…"
      : !user
          ? "Logg inn for å melde deg på"
          : already
              ? "Meld meg av"
              : "Meld deg på";

  const stack = attendees.slice(0, 5);
  const extra = total != null ? Math.max(0, total - stack.length) : 0;

  const Avatar = ({ a, size }: { a: Attendee; size: number }) => (
      <div
          className="overflow-hidden rounded-full bg-[#d9ece4] dark:bg-[#153a37]"
          style={{ width: size, height: size }}
      >
        {a.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={a.photoURL} alt={a.displayName} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
        ) : (
            <div className="flex h-full w-full items-center justify-center text-[13px] font-bold text-[#0e6b63] dark:text-[#7cc4b6]">
              {(a.displayName?.[0] ?? "U").toUpperCase()}
            </div>
        )}
      </div>
  );

  return (
      <section className="mt-4 flex flex-col gap-3.5 rounded-3xl bg-white p-4 shadow-sm dark:bg-[#0f2f2d]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <p className="text-xl font-extrabold tracking-tight text-neutral-900 dark:text-white">Påmelding</p>
            <p className="text-sm text-[#5e726e] dark:text-neutral-400">{countLabel}</p>
          </div>
          {stack.length > 0 && (
              <div className="flex items-center">
                {stack.map((a, i) => (
                    <div
                        key={a.id}
                        className="rounded-full border-2 border-white dark:border-[#0f2f2d]"
                        style={{ marginLeft: i === 0 ? 0 : -10, zIndex: stack.length - i }}
                    >
                      <Avatar a={a} size={28} />
                    </div>
                ))}
                {extra > 0 && <span className="ml-2 text-sm font-bold text-[#5e726e] dark:text-neutral-400">+{extra}</span>}
              </div>
          )}
        </div>

        <Button onClick={toggleRSVP} disabled={rsvping} variant={already ? "secondary" : "primary"} size="md" className="w-full">
          {buttonLabel}
        </Button>

        {errorMsg && <p className="text-sm text-[#b3261e]">{errorMsg}</p>}

        {!loading && attendees.length > 0 && (
            <ul className="rounded-2xl bg-[#f5f6f2] px-3 dark:bg-[#091e1d]">
              {attendees.map((a, i) => (
                  <li
                      key={a.id}
                      className={`flex items-center gap-3 py-2.5 ${i > 0 ? "border-t border-[#dde5de] dark:border-white/10" : ""}`}
                  >
                    <Avatar a={a} size={34} />
                    <span className="min-w-0 flex-1 truncate text-base font-semibold text-neutral-900 dark:text-white">
                      {a.displayName}
                      {user?.uid === a.id ? " (deg)" : ""}
                    </span>
                  </li>
              ))}
            </ul>
        )}

        {hasMore && (
            <button type="button" onClick={loadMore} className="self-center py-1 text-[15px] font-semibold text-[#0e6b63] hover:underline dark:text-[#7cc4b6]">
              Vis flere
            </button>
        )}
      </section>
  );
}
