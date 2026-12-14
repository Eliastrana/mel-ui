// components/PollBlock.tsx
"use client";

import AnimatedModal from "@/components/ui/AnimatedModal";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  subscribePoll,
  voteOnPoll,
  getMyVote,
  clearVoteOnPoll,
  type PollDoc,
} from "@/lib/polls";
import { getPublicUser, type PublicUser } from "@/lib/publicUsers";

type PollBlockProps = {
  // kommer fra Sanity-block
  pollId: string;
  question: string;
  options: { id: string; label: string }[];
};

export default function PollBlock({
  pollId,
  question,
  options,
}: PollBlockProps) {
  const { user, signInWithGoogle } = useAuth();
  const [poll, setPoll] = useState<PollDoc | null>(null);
  const [myChoice, setMyChoice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // publicUsers-profiler (uid -> { displayName, photoURL })
  const [profiles, setProfiles] = useState<Record<string, PublicUser | null>>(
    {},
  );

  // Modal for "Vis alle" – hvilken option vi ser på
  const [whoModalOptionId, setWhoModalOptionId] = useState<string | null>(null);

  // Hent poll-data (resultater)
  useEffect(() => {
    return subscribePoll(pollId, setPoll);
  }, [pollId]);

  // Hent mitt valg
  useEffect(() => {
    if (!user) {
      setMyChoice(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const v = await getMyVote(pollId, user.uid);
      if (!cancelled) setMyChoice(v);
    })();
    return () => {
      cancelled = true;
    };
  }, [user, pollId]);

  const effectivePoll = poll ?? {
    question,
    options: options.map((o) => ({
      id: o.id,
      label: o.label,
      votes: 0,
      userIds: [] as string[],
    })),
  };

  const totalVotes = useMemo(
    () => effectivePoll.options.reduce((sum, o) => sum + (o.votes ?? 0), 0),
    [effectivePoll],
  );

  const hasVoted = !!myChoice && !!user;
  const showResults = hasVoted; // <- kun etter at brukeren har stemt

  // Alle bruker-id-er som har stemt på noe (fra poll.options[].userIds)
  const allUserIds = useMemo(() => {
    if (!poll) return [];
    const s = new Set<string>();
    for (const opt of poll.options) {
      (opt.userIds ?? []).forEach((uid) => s.add(uid));
    }
    return Array.from(s);
  }, [poll]);

  // Slå opp profiler for alle voter-uids
  useEffect(() => {
    if (allUserIds.length === 0) return;

    const missing = allUserIds.filter((uid) => profiles[uid] === undefined);
    if (missing.length === 0) return;

    let cancelled = false;

    (async () => {
      const updates: Record<string, PublicUser | null> = {};

      await Promise.all(
        missing.map(async (uid) => {
          try {
            const profile = await getPublicUser(uid);
            updates[uid] = profile ?? null;
          } catch {
            updates[uid] = null;
          }
        }),
      );

      if (!cancelled) {
        setProfiles((prev) => ({ ...prev, ...updates }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [allUserIds, profiles]);

  const handleVote = async (optionId: string) => {
    if (!user) {
      // inviter til login
      await signInWithGoogle();
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    try {
      // Hvis bruker klikker på samme alternativ igjen → fjern stemmen
      if (myChoice === optionId) {
        await clearVoteOnPoll(pollId);
        setMyChoice(null);
      } else {
        // Vanlig stemme / bytte stemme
        await voteOnPoll(pollId, optionId);
        setMyChoice(optionId);
      }
    } catch (e) {
      console.error("vote error", e);
      setErrorMsg("Kunne ikke registrere stemmen. Prøv igjen.");
    } finally {
      setSaving(false);
    }
  };

  const renderOptionBar = (optionId: string) => {
    const opt = effectivePoll.options.find((o) => o.id === optionId);
    if (!opt) return null;
    const count = opt.votes ?? 0;
    const pct = totalVotes > 0 ? (count / totalVotes) * 100 : 0;

    // Før bruker har stemt: vis ingen bar i det hele tatt
    if (!showResults) return null;

    const isMine = myChoice === optionId;

    return (
      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
        <div
          className={
            "h-full rounded-full transition-all duration-500 ease-out " +
            (isMine
              ? "bg-[#0e6b63] dark:bg-blue-400"
              : "bg-neutral-900 dark:bg-neutral-100")
          }
          style={{ width: `${pct}%` }}
        />
      </div>
    );
  };

  // Hvilken option er valgt i "Vis alle"-modalen?
  const modalOption =
    whoModalOptionId != null
      ? (effectivePoll.options.find((o) => o.id === whoModalOptionId) ?? null)
      : null;

  return (
    <>
      <section className="my-8 max-w-2xl rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50">
        <div className="mb-3 md:flex items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Avstemning
            </div>
            <h1 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
              {question}
            </h1>
            {showResults && totalVotes > 0 && (
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                {totalVotes} stemme{totalVotes === 1 ? "" : "r"}
              </p>
            )}
          </div>

          {/* Info / login-knapp */}
          {!user && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="rounded-full bg-neutral-900 px-4 py-2 text-xs font-medium text-white shadow-md transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100"
            >
              Logg inn for å stemme
            </button>
          )}
          {user && !hasVoted && (
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              Velg et alternativ for å se resultatene
            </span>
          )}
          {user && hasVoted && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400">
              Du har stemt
            </span>
          )}
        </div>

        {/* Alternativene – alltid synlige */}
        <div className="space-y-3">
          {options.map((opt) => {
            const isMine = myChoice === opt.id;
            const current = effectivePoll.options.find((o) => o.id === opt.id);
            const votes = current?.votes ?? 0;
            const voterIds = (current?.userIds ?? []) as string[];

            const avatarsToShow = voterIds.slice(0, 5);

            return (
                <div key={opt.id} className="space-y-1">
                  <button
                      type="button"
                      disabled={saving || !user}
                      onClick={() => handleVote(opt.id)}
                      className={
                          "w-full rounded-xl border px-3 py-2 text-left text-sm transition disabled:opacity-70 " +
                          "text-neutral-950 dark:text-neutral-50 " +     // <- her
                          (isMine
                              ? "border-blue-500 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/40"
                              : "border-neutral-200 bg-white hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800")
                      }
                  >

                    <div className="sm:flex  items-center justify-between gap-2">
                      <span className="font-medium">{opt.label}</span>

                      {/* Tekst med stemmer vises først ETTER stemmegivning */}
                      {showResults && (
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            {votes} stemme{votes === 1 ? "" : "r"}
                            {isMine && " • Din stemme"}
                          </p>
                      )}
                    </div>

                    {renderOptionBar(opt.id)}
                  </button>

                  {/* Avatar-rad under alternativet – kun etter at bruker har stemt */}
                  {showResults && voterIds.length > 0 && (
                      <div className="flex items-center justify-between gap-2 pl-1">
                        <div className="flex -space-x-2">
                          {avatarsToShow.map((uid) => {
                            const profile = profiles[uid];
                            const name =
                                profile?.displayName ?? `Bruker ${uid.slice(0, 6)}…`;
                            const photoURL = profile?.photoURL ?? null;

                            const initials = name
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((p) => p[0] ?? "")
                                .join("")
                                .toUpperCase();

                            return (
                                <div
                                    key={uid}
                                    className="h-7 w-7 rounded-full border border-white bg-neutral-200 text-[10px] font-semibold text-neutral-800 shadow-sm dark:border-neutral-900 dark:bg-neutral-700 dark:text-neutral-50 overflow-hidden flex items-center justify-center"
                                    title={name}
                                >
                                  {photoURL ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                          src={photoURL}
                                          alt={name}
                                          className="h-full w-full object-cover"
                                          referrerPolicy="no-referrer"
                                      />
                                  ) : (
                                      <span>{initials}</span>
                                  )}
                                </div>
                            );
                          })}
                        </div>

                        {voterIds.length > avatarsToShow.length && (
                            <button
                                type="button"
                                onClick={() => setWhoModalOptionId(opt.id)}
                                className="text-[11px] text-neutral-600 underline decoration-dotted hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-neutral-100"
                            >
                              Vis alle ({voterIds.length})
                            </button>
                        )}
                      </div>
                  )}
                </div>
            );
          })}
        </div>

        {errorMsg && (
            <p className="mt-3 text-xs text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
        )}
      </section>

      {/* MODAL: "Vis alle" stemmer på et gitt alternativ */}
      <AnimatedModal
        isOpen={!!modalOption}
        onClose={() => setWhoModalOptionId(null)}
        title={modalOption ? `Stemmer: ${modalOption.label}` : undefined}
        maxWidthClassName="max-w-md"
        zIndexClassName="z-[90]"
      >
        {modalOption && (
          <div className="rounded-2xl bg-[#f5f6f2] px-3 dark:bg-[#091e1d]">
            {(modalOption.userIds ?? []).map((uid, i) => {
              const profile = profiles[uid];
              const name = profile?.displayName ?? `Bruker ${uid.slice(0, 6)}…`;
              const photoURL = profile?.photoURL ?? null;
              const initials = name
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0] ?? "")
                .join("")
                .toUpperCase();

              return (
                <div
                  key={uid}
                  className={`flex items-center gap-3 py-2.5 ${i > 0 ? "border-t border-[#dde5de] dark:border-white/10" : ""}`}
                >
                  <div className="h-8 w-8 flex-shrink-0 overflow-hidden rounded-full bg-[#d9ece4] dark:bg-[#153a37]">
                    {photoURL ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoURL} alt={name} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[#0e6b63] dark:text-[#7cc4b6]">
                        {initials}
                      </div>
                    )}
                  </div>
                  <span className="min-w-0 flex-1 truncate text-base font-semibold">{name}</span>
                  {user?.uid === uid && (
                    <span className="rounded-full bg-[#d9ece4] px-2 py-0.5 text-xs font-bold text-[#0e6b63] dark:bg-[#153a37] dark:text-[#7cc4b6]">
                      Deg
                    </span>
                  )}
                </div>
              );
            })}

            {(!modalOption.userIds || modalOption.userIds.length === 0) && (
              <p className="py-4 text-center text-sm text-[#5e726e] dark:text-neutral-400">
                Ingen stemmer ennå på dette alternativet.
              </p>
            )}
          </div>
        )}
      </AnimatedModal>
    </>
  );
}
