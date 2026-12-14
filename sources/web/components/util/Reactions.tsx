// components/Reactions.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import AnimatedModal from "@/components/ui/AnimatedModal";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  subscribeReactions,
  toggleReaction,
  type ReactionDoc,
} from "@/lib/reactions";
import { getPublicUser, type PublicUser } from "@/lib/publicUsers";
import {
  subscribeMyComments,
  subscribeMyReactions,
  type MyComment,
  type MyReaction,
} from "@/lib/userActivity";

// 👇 Vanlige reaksjoner
const BASE_REACTIONS = [
  { id: "like", iconSrc: "/reactions/like.png", label: "Likte" },
  { id: "love", iconSrc: "/reactions/hjerte.png", label: "Elsker" },
  { id: "funny", iconSrc: "/reactions/omsorg.png", label: "Omsorg" },
  { id: "wow", iconSrc: "/reactions/frida.png", label: "Wow" },
  { id: "clap", iconSrc: "/reactions/latter.png", label: "Latter" },
];

// 👇 Spesial-reaksjoner som låses opp via achievements
const COMMENT_BADGE_REACTION = {
  id: "comment_master",
  iconSrc: "/reactions/looking.png", // ditt ikon
  label: "Ta en titt",
};

const REACTION_BADGE_REACTION = {
  id: "reaction_master",
  iconSrc: "/reactions/cool.png", // ditt ikon
  label: "Kul",
};

// Alle typer som kan eksistere i databasen (vises for alle)
const ALL_REACTIONS = [
  ...BASE_REACTIONS,
  COMMENT_BADGE_REACTION,
  REACTION_BADGE_REACTION,
];

// Hvilke spesial-reaksjoner låses opp av hva
type UnlockType = "comments" | "reactions";

const SPECIAL_UNLOCK: Record<string, UnlockType> = {
  comment_master: "comments",
  reaction_master: "reactions",
};

const SPECIAL_REACTION_IDS = new Set(Object.keys(SPECIAL_UNLOCK));

// terskler – hold dem i sync med Achievements.tsx
const COMMENT_THRESHOLD = 10;
const REACTION_THRESHOLD = 10;

type ReactionsProps = {
  occurrenceId: string;
};

export default function Reactions({ occurrenceId }: ReactionsProps) {
  const { user, signInWithGoogle } = useAuth();
  const [reactionDocs, setReactionDocs] = useState<ReactionDoc[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // publicUsers-profiler slått opp på uid
  const [profiles, setProfiles] = useState<Record<string, PublicUser | null>>(
    {},
  );
  const [whoModalOpen, setWhoModalOpen] = useState(false);

  // Egne stats (for å avgjøre om badges er låst opp)
  const [myComments, setMyComments] = useState<MyComment[]>([]);
  const [myReactions, setMyReactions] = useState<MyReaction[]>([]);

  // Modal som viser progresjon for å låse opp spesial-emoji
  const [unlockModal, setUnlockModal] = useState<null | UnlockType>(null);

  // Subscribe til reaksjoner for denne occurrenceId
  useEffect(
    () => subscribeReactions(occurrenceId, setReactionDocs),
    [occurrenceId],
  );

  // Subscribe til mine kommentarer / reaksjoner (for achievements)
  useEffect(() => {
    if (!user) {
      setMyComments([]);
      setMyReactions([]);
      return;
    }

    const unsubComments = subscribeMyComments(user.uid, setMyComments);
    const unsubReactions = subscribeMyReactions(user.uid, setMyReactions);

    return () => {
      unsubComments?.();
      unsubReactions?.();
    };
  }, [user]);

  const commentCount = myComments.length;
  const reactionCount = myReactions.length;

  const hasCommentBadge = commentCount >= COMMENT_THRESHOLD;
  const hasReactionBadge = reactionCount >= REACTION_THRESHOLD;

  const commentProgress = Math.min(1, commentCount / COMMENT_THRESHOLD);
  const reactionsProgress = Math.min(1, reactionCount / REACTION_THRESHOLD);

  // ReactionDoc[] → Map for kjapp lookup
  const reactionMap = useMemo(() => {
    const m = new Map<string, ReactionDoc>();
    for (const r of reactionDocs) m.set(r.id, r);
    return m;
  }, [reactionDocs]);

  // Hjelpefunksjon: kan *denne* brukeren bruke denne reaksjonen?
  const canUseReaction = (reactionId: string): boolean => {
    const unlockType = SPECIAL_UNLOCK[reactionId];
    if (!unlockType) return true; // ikke spesial → alltid lov

    if (unlockType === "comments") return hasCommentBadge;
    if (unlockType === "reactions") return hasReactionBadge;

    return false;
  };

  const handleReactionClick = async (reactionId: string, iconSrc: string) => {
    const unlockType = SPECIAL_UNLOCK[reactionId];

    // Ikke logget inn → logg inn som før (og så får de se progresjon etterpå)
    if (!user) {
      await signInWithGoogle();
      return;
    }

    // Hvis dette er en spesial-reaksjon og brukeren IKKE har låst den opp:
    if (unlockType && !canUseReaction(reactionId)) {
      setUnlockModal(unlockType); // vis progresjons-modal i stedet for toggle
      return;
    }

    try {
      setErrorMsg(null);
      await toggleReaction(occurrenceId, reactionId, iconSrc, user.uid);
    } catch {
      setErrorMsg("Kunne ikke oppdatere reaksjonen.");
    }
  };

  // Hent alle unike bruker-IDer som har reagert
  const allUserIds = useMemo(() => {
    const set = new Set<string>();
    for (const doc of reactionDocs) {
      (doc.users ?? []).forEach((uid) => set.add(uid));
    }
    return Array.from(set);
  }, [reactionDocs]);

  // Slå opp profiler for de userId-ene vi ennå ikke har i cache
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
            updates[uid] = profile; // kan være null hvis ikke finnes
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

  // Hvilke reaksjoner er aktive (minst én bruker) – basert på ALLE typer
  const activeReactions = useMemo(
    () =>
      ALL_REACTIONS.map((r) => ({
        ...r,
        doc: reactionMap.get(r.id),
      })).filter((r) => (r.doc?.users?.length ?? 0) > 0),
    [reactionMap],
  );

  return (
    <>
      <section className="mb-6 mt-4">
        {/* STOR VISNING AV AKTIVE REAKSJONER (alle ser spesial-emoji hvis den er brukt) */}
        {activeReactions.length > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
            {activeReactions.map((r) => {
              const users = r.doc?.users ?? [];
              const count = users.length;
              const reactedByMe = !!user && users.includes(user.uid);

              const isSpecial = SPECIAL_REACTION_IDS.has(r.id);

              const baseChipClasses =
                "group inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition relative transform";

              const chipClasses = reactedByMe
                ? `${baseChipClasses} border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200`
                : `${baseChipClasses} border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800`;

              const finalClasses = isSpecial
                ? `${chipClasses} hover:scale-105 hover:-rotate-1`
                : chipClasses;

              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleReactionClick(r.id, r.iconSrc)}
                  className={finalClasses}
                >
                  {isSpecial && (
                    <>
                      {/* ytre gylden, roterende shine */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-[2px] -z-10 rounded-full
                   bg-[conic-gradient(from_0deg,rgba(251,191,36,0.1),rgba(252,211,77,0.9),rgba(251,191,36,0.1))]
                   animate-spin-slow blur-[1px]"
                      />
                      {/* indre glow */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -z-10 rounded-full
                   bg-gradient-to-r from-amber-300/40 via-yellow-200/40 to-amber-400/40"
                      />
                      {/* liten krone/stjerne oppe i hjørnet */}
                    </>
                  )}

                  <div className="relative h-16 w-16">
                    <img
                      src={r.iconSrc}
                      alt={r.label}
                      className={
                        isSpecial
                          ? "relative h-full w-full object-contain transition-transform duration-200 group-hover:scale-110"
                          : "relative h-full w-full object-contain"
                      }
                    />
                  </div>
                  <span className="text-[11px] opacity-80">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Knapp for å se hvem som har reagert */}
        {activeReactions.length > 0 && (
          <button
            type="button"
            onClick={() => setWhoModalOpen(true)}
            className="mb-3 inline-flex items-center gap-1 text-xs text-neutral-700 underline decoration-dotted hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-neutral-100"
          >
            Se hvem som har reagert
          </button>
        )}

        {/* LITEN SELECTOR-RAD (for å velge / prøve å velge reaksjon) */}
        <div>
          <h1 className="mb-1 text-sm font-medium text-neutral-800 dark:text-neutral-100">
            Velg en reaksjon:
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            {ALL_REACTIONS.map((r) => {
              const doc = reactionMap.get(r.id);
              const users = doc?.users ?? [];
              const reactedByMe = !!user && users.includes(user.uid);

              const unlockType = SPECIAL_UNLOCK[r.id];
              const isSpecial = !!unlockType;

              const isUnlocked =
                !unlockType ||
                (unlockType === "comments"
                  ? hasCommentBadge
                  : hasReactionBadge);

              const baseClasses =
                "inline-flex items-center justify-center rounded-full border px-2 py-1 text-xs transition relative";

              let btnClasses: string;
              if (isUnlocked) {
                btnClasses = reactedByMe
                  ? `${baseClasses} border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/40`
                  : `${baseClasses} border-neutral-300 bg-neutral-50 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800`;
              } else {
                // Låst spesial-emoji: ser fortsatt fancy ut, men litt mer dempet
                btnClasses = `${baseClasses} border-amber-500/70 bg-neutral-900/80 text-neutral-100 opacity-90 hover:opacity-100 dark:bg-neutral-900`;
              }

              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleReactionClick(r.id, r.iconSrc)}
                  className={btnClasses}
                  title={
                    isUnlocked
                      ? r.label
                      : unlockType === "comments"
                        ? "Lås opp ved å skrive flere kommentarer"
                        : unlockType === "reactions"
                          ? "Lås opp ved å reagere på flere saker"
                          : r.label
                  }
                >
                  {/* 🌟 Gylden shine rundt spesial-emoji i selector også */}
                  {isSpecial && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[1.5px] -z-10 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 border-amber-400 opacity-80 blur-[1px] animate-pulse"
                    />
                  )}

                  <div className="relative h-10 w-10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={r.iconSrc}
                      alt={r.label}
                      className="relative h-full w-full object-contain"
                    />
                  </div>

                  {/* Liten lås-ikon hvis låst */}
                  {!isUnlocked && (
                    <span className="ml-1 text-[10px] opacity-80">🔒</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
            {errorMsg}
          </p>
        )}
      </section>

      {/* MODAL: viser hvem som har reagert med hva */}
      <AnimatedModal
        isOpen={whoModalOpen && activeReactions.length > 0}
        onClose={() => setWhoModalOpen(false)}
        title="Reaksjoner"
        maxWidthClassName="max-w-md"
        zIndexClassName="z-[90]"
      >
        <div className="space-y-3">
          {activeReactions.map((r) => {
            const users = r.doc?.users ?? [];
            if (users.length === 0) return null;

            return (
              <section key={r.id} className="rounded-2xl bg-[#f5f6f2] p-3 dark:bg-[#091e1d]">
                <div className="mb-1 flex items-center gap-2.5 px-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.iconSrc} alt="" className="h-8 w-8 object-contain" />
                  <p className="text-base font-bold">
                    {r.label}
                    <span className="ml-1.5 font-semibold text-[#5e726e] dark:text-neutral-400">{users.length}</span>
                  </p>
                </div>

                <ul>
                  {users.map((uid, i) => {
                    const profile = profiles[uid];
                    const name = profile?.displayName ?? `Bruker ${uid.slice(0, 6)}…`;
                    const photoURL = profile?.photoURL ?? null;

                    return (
                      <li
                        key={uid}
                        className={`flex items-center gap-3 px-1 py-2 ${i > 0 ? "border-t border-[#dde5de] dark:border-white/10" : ""}`}
                      >
                        <div className="h-8 w-8 flex-shrink-0 overflow-hidden rounded-full bg-[#d9ece4] dark:bg-[#153a37]">
                          {photoURL ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={photoURL}
                              alt={name}
                              className="h-full w-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[#0e6b63] dark:text-[#7cc4b6]">
                              {name
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((p) => p[0] ?? "")
                                .join("")
                                .toUpperCase()}
                            </div>
                          )}
                        </div>
                        <span className="min-w-0 flex-1 truncate text-base font-semibold">{name}</span>
                        {user?.uid === uid && (
                          <span className="rounded-full bg-[#d9ece4] px-2 py-0.5 text-xs font-bold text-[#0e6b63] dark:bg-[#153a37] dark:text-[#7cc4b6]">
                            Deg
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </AnimatedModal>

      {/* MODAL: progresjon for å låse opp spesial-emoji */}
      <AnimatedModal
        isOpen={!!unlockModal}
        onClose={() => setUnlockModal(null)}
        title="Lås opp spesial-reaksjon"
        maxWidthClassName="max-w-md"
        zIndexClassName="z-[95]"
      >
        {(() => {
          const byComments = unlockModal === "comments";
          const count = byComments ? commentCount : reactionCount;
          const threshold = byComments ? COMMENT_THRESHOLD : REACTION_THRESHOLD;
          const progress = byComments ? commentProgress : reactionsProgress;
          return (
            <div className="space-y-4">
              <p className="text-base leading-relaxed">
                {byComments ? "Denne spesial-reaksjonen låses opp når du har skrevet " : "Denne spesial-reaksjonen låses opp når du har reagert på "}
                <strong>{threshold}</strong>
                {byComments ? " kommentarer." : " saker."}
              </p>

              <div className="rounded-2xl bg-[#f5f6f2] p-4 dark:bg-[#091e1d]">
                <div className="mb-2 flex items-baseline justify-between text-sm">
                  <span className="text-[#5e726e] dark:text-neutral-400">
                    {byComments ? "Kommentarer skrevet" : "Reaksjoner gitt"}
                  </span>
                  <span className="text-base font-bold">
                    {count} / {threshold}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#d9ece4] dark:bg-[#153a37]">
                  <div
                    className="h-full rounded-full bg-[#0e6b63] transition-all dark:bg-[#4a9c8e]"
                    style={{ width: `${Math.min(100, progress * 100)}%` }}
                  />
                </div>
              </div>

              <p className="text-sm text-[#5e726e] dark:text-neutral-400">
                Fortsett å være aktiv, så låser du den opp automatisk ✨
              </p>
            </div>
          );
        })()}
      </AnimatedModal>
    </>
  );
}
