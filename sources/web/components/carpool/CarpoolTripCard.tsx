// components/carpool/CarpoolTripCard.tsx
"use client";

import Image from "next/image";
import type { CarpoolTrip } from "@/lib/carpool";
import type { PublicUser } from "@/lib/publicUsers";
import {useState} from "react";
import ConfirmActionModal from "@/components/ui/ConfirmActionModal";

type CarpoolTripCardProps = {
  trip: CarpoolTrip;
  currentUserId: string | null;
  publicUsers: Map<string, PublicUser>;
  onJoin: () => void;
  onLeave: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function CarpoolTripCard({
  trip,
  currentUserId,
  publicUsers,
  onJoin,
  onLeave,
  onEdit,
  onDelete,
}: CarpoolTripCardProps) {
  const {
    from,
    to,
    date,
    time,
    arrivalTime,
    seats,
    note,
    coverImageUrl,
    ownerId,
    ownerName,
    ownerPhotoUrl,
    createdAt,
    joinedUserIds,
  } = trip;

  const ownerPublic = publicUsers.get(ownerId);
  const displayName = ownerPublic?.displayName ?? ownerName ?? "Ukjent";
  const displayPhoto = ownerPublic?.photoURL ?? ownerPhotoUrl ?? null;

  const trimmedName = displayName.trim();
  const nameParts = trimmedName.split(/\s+/);
  const initials = (
    (nameParts[0]?.[0] ?? "U") + (nameParts[1]?.[0] ?? "")
  ).toUpperCase();

  const createdText =
    createdAt != null
      ? createdAt.toLocaleDateString("nb-NO", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      : "Nylig";

  // Penere dato/tid for avreise
  let departureText = `${date} kl. ${time}`;
  try {
    const [year, month, day] = date.split("-").map(Number);
    const [hour, minute] = time.split(":").map(Number);
    if (!Number.isNaN(year) && !Number.isNaN(month) && !Number.isNaN(day)) {
      const d = new Date(year, (month ?? 1) - 1, day, hour ?? 0, minute ?? 0);
      departureText = d.toLocaleString("nb-NO", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  } catch {
    // fallback
  }

  const arrivalTimeDisplay =
    arrivalTime && arrivalTime.length >= 4 ? arrivalTime : "ukjent";

  const joinedSet = new Set(joinedUserIds);
  const isOwner = currentUserId === ownerId;
  const isJoined = currentUserId != null && joinedSet.has(currentUserId);
  const passengers = joinedUserIds.filter((uid) => uid !== ownerId);
  const seatsTaken = joinedUserIds.length;
  const seatsLeft = Math.max(seats - seatsTaken, 0);
  const isFull = seatsLeft <= 0;

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);


  // inne i komponenten, der du har seatsLeft:
  let seatsSeverityClass = "";
  if (seatsLeft <= 0) {
    seatsSeverityClass = "bg-gray-300 text-gray-700";
  } else if (seatsLeft === 1) {
    seatsSeverityClass = "bg-red-100 text-red-800 border-red-300";
  } else if (seatsLeft === 2) {
    seatsSeverityClass = "bg-amber-100 text-amber-800 border-amber-300";
  } else {
    seatsSeverityClass = "bg-emerald-100 text-emerald-800 border-emerald-300";
  }

  const canJoin = !isOwner && !isJoined && !isFull && currentUserId != null;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition  dark:border-gray-700 dark:bg-neutral-900">
      <div className="relative h-44 w-full">
        <Image
          src={coverImageUrl}
          alt={`${from} til ${to}`}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          className="object-cover"
        />

        {/* 🌈 Gradient bak innholdet – mørk nederst, lys øverst */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-white/10" />

        <div className="absolute top-3 left-4">
          <span className="inline-flex items-center rounded-full text-xs bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-800 dark:bg-blue-900/40 dark:text-blue-100">
            {departureText}
          </span>
        </div>

        <div className="absolute top-3 right-4">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${seatsSeverityClass}`}
          >
            {seatsLeft <= 0 ? "Fullt" : `${seatsLeft} plasser igjen`}
          </span>
        </div>

        {/* Sjåfør-overlay nederst over gradienten */}
        <div className="absolute bottom-2 left-4 flex items-center gap-2 text-white">
          <div className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full ring-1 ring-gray-300/70">
            {displayPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayPhoto}
                alt={displayName}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-gray-200/90 text-xs font-semibold dark:bg-gray-700">
                {initials}
              </span>
            )}
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[11px] opacity-80">Sjåfør</span>
            <span className="text-sm font-semibold md:text-base">
              {displayName}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* Fra / til med bil + tider under stedene */}
        <div className="relative">
          <div className="flex items-center gap-3 px-2 py-1 text-sm font-medium">
            {/* Fra-sted + avreise */}
            <div className="flex min-w-0 flex-col text-left">
              <span className="truncate">{from}</span>
              <span className="text-[11px] font-normal text-gray-500 dark:text-gray-400">
                Avreise kl. {time}
              </span>
            </div>

            {/* Dotted lines + bil */}
            <div className="flex flex-1 items-center gap-2">
              <span className="h-px flex-1 border-t border-dotted border-gray-300 dark:border-gray-600" />
              <span className="material-symbols-outlined text-base">
                directions_car
              </span>
              <span className="h-px flex-1 border-t border-dotted border-gray-300 dark:border-gray-600" />
            </div>

            {/* Til-sted + ankomst */}
            <div className="flex min-w-0 flex-col text-right">
              <span className="truncate">{to}</span>
              <span className="text-[11px] font-normal text-gray-500 dark:text-gray-400">
                Ankomst kl. {arrivalTimeDisplay}
              </span>
            </div>
          </div>
        </div>

        <div>
          {note && (
            <p className="line-clamp-3 text-sm text-gray-600 dark:text-gray-300">
              {note}
            </p>
          )}
        </div>

        {/* Passasjerer + plasser-info */}
        <div className="flex flex-col gap-1 mt-4">
          <div className="flex items-center justify-between">
            <span className="text-base font-medium  dark:text-gray-400">
              Påmeldte:
            </span>
            <span className="text-base text-gray-500 dark:text-gray-400">
              {seatsTaken}/{seats}
            </span>
          </div>

          {passengers.length === 0 ? (
            <p className="text-xs">
              Ingen har meldt seg på enda.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {passengers.map((uid) => {
                const pu = publicUsers.get(uid);
                const name = pu?.displayName ?? "Ukjent";
                const pPhoto = pu?.photoURL ?? null;
                const parts = name.trim().split(/\s+/);
                const init = (
                  (parts[0]?.[0] ?? "U") + (parts[1]?.[0] ?? "")
                ).toUpperCase();

                return (
                  <div
                    key={uid}
                    className="flex items-center gap-3 rounded-full px-2 py-1"
                  >
                    <div className="h-12 w-12 overflow-hidden rounded-full ring-1 ring-gray-300 dark:ring-gray-600">
                      {pPhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={pPhoto}
                          alt={name}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-gray-300 text-xs font-semibold dark:bg-gray-700">
                          {init}
                        </span>
                      )}
                    </div>
                    <span className="truncate">{name}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between pt-2 text-sm">
          <div />

          {/* Bli med / status */}
          <div className="text-right">
            {isOwner ? (
              <span className="text-xs text-gray-500">Dette er din tur</span>
            ) : currentUserId == null ? (
              <span className="text-xs text-gray-500">
                Logg inn for å bli med
              </span>
            ) : (
              <>
                {isJoined ? (
                  <button
                    type="button"
                    onClick={onLeave}
                    className="inline-flex items-center rounded-full border border-gray-300 px-3 py-1 text-xs font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-800"
                  >
                    Du er med – fjern meg
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canJoin}
                    onClick={onJoin}
                    className="inline-flex items-center rounded-full bg-blue-600 px-3 py-1 text-xs font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
                  >
                    {isFull ? "Fullt" : "Bli med på tur"}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {isOwner && (
            <div className="mt-2 flex justify-end gap-2 text-xs">
              <button
                  type="button"
                  onClick={onEdit}
                  className="rounded-full border border-gray-300 px-3 py-1 font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-800"
              >
                Rediger tur
              </button>
              <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="rounded-full border border-red-300 px-3 py-1 font-medium text-red-700 hover:bg-red-50 dark:border-red-500/70 dark:text-red-200 dark:hover:bg-red-950/40"
              >
                Slett
              </button>

            </div>
        )}
      </div>

      <ConfirmActionModal
          isOpen={confirmDeleteOpen}
          onClose={() => setConfirmDeleteOpen(false)}
          title="Slett tur?"
          description="Denne turen blir slettet for alle. Dette kan ikke angres."
          confirmText="Slett"
          cancelText="Avbryt"
          danger
          onConfirm={async () => {
            try {
              await onDelete(); // your parent handler should actually delete the trip
            } finally {
              setConfirmDeleteOpen(false);
            }
          }}
      />

    </article>
  );
}
