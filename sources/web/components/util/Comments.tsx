// components/Comments.tsx
"use client";

import Button from "@/design-system/ui/Button";
import { useEffect, useMemo, useState } from "react";
import { addComment, subscribeComments, deleteComment } from "@/lib/comments";
import { useAuth } from "@/components/auth/AuthProvider";
import dayjs from "@/app/utils/dayjsConfig";

type Item = {
  id: string;
  text: string;
  displayName: string;
  userId: string;
  photoURL?: string | null;
  createdAt?: Date;
};

export default function Comments({ occurrenceId }: { occurrenceId: string }) {
  const { user, signInWithGoogle } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Hent kommentarer
  useEffect(() => subscribeComments(occurrenceId, setItems), [occurrenceId]);

  const submit = async () => {
    if (!user || !text.trim()) return;
    setPosting(true);
    setErrorMsg(null);
    try {
      await addComment(occurrenceId, {
        text: text.trim(),
        userId: user.uid,
        displayName: user.displayName ?? "Ukjent",
        photoURL: user.photoURL,
      });
      setText("");
    } catch {
      setErrorMsg("Kunne ikke poste kommentaren.");
    } finally {
      setPosting(false);
    }
  };

  const onDelete = async (commentId: string, ownerUid: string) => {
    if (!user || user.uid !== ownerUid) return;
    setDeletingId(commentId);
    setErrorMsg(null);
    try {
      // optimistic UI
      setItems((prev) => prev.filter((x) => x.id !== commentId));
      await deleteComment(occurrenceId, user.uid, commentId);
    } catch {
      setErrorMsg("Kunne ikke slette kommentaren.");
    } finally {
      setDeletingId(null);
    }
  };

  // Tidsoppdatering for "for X minutter siden"
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  // Current viewer fallbacks (for input-avatar)
  const viewerName = user?.displayName ?? "Ukjent bruker";
  const viewerInitials = useMemo(() => {
    const parts = viewerName.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? "U") + (parts[1]?.[0] ?? "")).toUpperCase();
  }, [viewerName]);

  return (
    <section className="mt-6">
      <h3 className="text-2xl mb-3">Kommentarer</h3>

      {/* Form */}
      {/* Form */}
      {user ? (
        <div className="flex gap-2 mb-2">
          <div className="w-9 h-9 rounded-full overflow-hidden ring-1 ring-gray-300 dark:ring-gray-600 flex-shrink-0">
            {user.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.photoURL}
                alt={viewerName}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="w-full h-full flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-xs font-semibold">
                {viewerInitials}
              </span>
            )}
          </div>

          {/* 👇 denne div-en får flex-1, så inputområdet blir full bredde */}
          <div className="flex-1 flex gap-2 items-end">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Skriv en kommentar…"
              className="flex-1 rounded-2xl px-3 py-2 dark:bg-neutral-900 resize-none"
            />

            <button
              onClick={submit}
              disabled={posting || !text.trim()}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0e6b63] text-white disabled:opacity-50 dark:bg-[#4a9c8e] dark:text-[#091e1d]"
            >
              <span className="material-symbols-outlined text-[18px]">
                send
              </span>
            </button>
          </div>
        </div>
      ) : (
        <Button onClick={signInWithGoogle} variant="secondary" size="md" className="mb-2">
          Logg inn for å kommentere
        </Button>
      )}

      {errorMsg && <p className="text-sm text-red-600 mb-2">{errorMsg}</p>}

      {/* List */}
      <ul className="space-y-3 mt-10">
        {items.map((c) => {
          const initials = (
            (c.displayName?.split(/\s+/)[0]?.[0] ?? "U") +
            (c.displayName?.split(/\s+/)[1]?.[0] ?? "")
          ).toUpperCase();
          const canDelete = user?.uid === c.userId;

          return (
            <li key={c.id} className="pb-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full overflow-hidden ring-1 ring-gray-300 dark:ring-gray-600 flex-shrink-0">
                  {c.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={c.photoURL}
                      alt={c.displayName}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="w-full h-full flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-xs font-semibold">
                      {initials}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 flex justify-between">
                  <div>
                    <div className="text-sm font-medium">{c.displayName}</div>
                    {c.createdAt && (
                      <div
                        className="text-xs text-gray-500"
                        title={c.createdAt.toLocaleString("no-NO")}
                      >
                        {dayjs(c.createdAt).fromNow()}
                      </div>
                    )}
                    <div className="text-sm mt-1">{c.text}</div>
                  </div>

                  <div>
                    {canDelete && (
                      <div className="mt-2">
                        <button
                          onClick={() => onDelete(c.id, c.userId)}
                          disabled={deletingId === c.id}
                          className="text-xs text-red-600 hover:underline disabled:opacity-60"
                        >
                          <span className="material-symbols-outlined">
                            delete
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}

        {items.length === 0 && (
          <p className="text-sm text-gray-500">Ingen kommentarer ennå.</p>
        )}
      </ul>
    </section>
  );
}
