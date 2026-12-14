// components/carpool/CarpoolNeedCard.tsx
"use client";

import type { CarpoolNeed } from "@/lib/carpoolNeeds";
import type { PublicUser } from "@/lib/publicUsers";
import { useState } from "react";
import ConfirmActionModal from "@/components/ui/ConfirmActionModal";

type CarpoolNeedCardProps = {
  need: CarpoolNeed;
  currentUserId: string | null;
  publicUsers: Map<string, PublicUser>;
  onDelete: () => void | Promise<void>;
};

export default function CarpoolNeedCard({
                                          need,
                                          currentUserId,
                                          publicUsers,
                                          onDelete,
                                        }: CarpoolNeedCardProps) {
  const {
    from,
    to,
    date,
    time,
    seatsNeeded,
    note,
    ownerId,
    ownerName,
    ownerPhotoUrl,
    createdAt,
    phoneNumber,
  } = need;

  const ownerPublic = publicUsers.get(ownerId);
  const displayName = ownerPublic?.displayName ?? ownerName ?? "Ukjent";
  const displayPhoto = ownerPublic?.photoURL ?? ownerPhotoUrl ?? null;

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  // Formater tidspunkt litt penere
  let whenText = `${date} kl. ${time}`;
  try {
    const [year, month, day] = date.split("-").map(Number);
    const [hour, minute] = time.split(":").map(Number);
    if (!Number.isNaN(year) && !Number.isNaN(month) && !Number.isNaN(day)) {
      const d = new Date(year, (month ?? 1) - 1, day, hour ?? 0, minute ?? 0);
      whenText = d.toLocaleString("nb-NO", {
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

  const isOwner = currentUserId === ownerId;

  return (
      <>
        <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition dark:border-gray-700 dark:bg-neutral-900">
          {/* Header-tag: rute */}
          <div className="border-b border-gray-100 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-800 dark:border-gray-800 dark:bg-neutral-900 dark:text-gray-100">
            <div className="flex items-center gap-3">
              <span className="max-w-[30%] truncate text-left">{from}</span>
              <div className="flex flex-1 items-center gap-2">
                <span className="h-px flex-1 border-t border-dotted border-gray-400 dark:border-gray-500" />
                <span className="material-symbols-outlined text-base">
                directions_car
              </span>
                <span className="h-px flex-1 border-t border-dotted border-gray-400 dark:border-gray-500" />
              </div>
              <span className="max-w-[30%] truncate text-right">{to}</span>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-100">
              Trenger skyss
            </span>
              <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-800 dark:bg-blue-900/40 dark:text-blue-100">
              {whenText}
            </span>
            </div>

            <div>
              <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">
                Antall personer:{" "}
                <span className="font-semibold">{seatsNeeded}</span>
              </p>
              <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">
                Tid: <span className="font-semibold">{time}</span>
              </p>
              {note && (
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    {note}
                  </p>
              )}
            </div>

            {/* Person som trenger skyss + kontakt */}
            <div className="mt-auto flex flex-col justify-between pt-2 text-sm">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full ring-1 ring-gray-300 dark:ring-gray-600">
                  {displayPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                          src={displayPhoto}
                          alt={displayName}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                      />
                  ) : (
                      <span className="flex h-full w-full items-center justify-center bg-gray-200 text-xs font-semibold dark:bg-gray-700">
                    {initials}
                  </span>
                  )}
                </div>

                <div className="flex flex-col">
                  <span className="text-[11px] text-gray-500">Trenger skyss</span>
                  <span className="text-sm font-medium">{displayName}</span>

                  {phoneNumber && (
                      <a
                          href={`tel:${phoneNumber}`}
                          className="text-xs text-blue-700 underline underline-offset-2 dark:text-blue-300"
                      >
                        {phoneNumber}
                      </a>
                  )}
                </div>
              </div>

              <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                {phoneNumber ? (
                    <span>Ta kontakt på telefon hvis du har plass i bilen.</span>
                ) : (
                    <span>
                  Ta kontakt med personen via andre kanaler hvis du kan tilby
                  plass.
                </span>
                )}
              </div>
            </div>

            {isOwner && (
                <div className="mt-2 flex justify-end gap-2 text-xs">
                  <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="rounded-full border border-red-300 px-3 py-1 font-medium text-red-700 hover:bg-red-50 dark:border-red-500/70 dark:text-red-200 dark:hover:bg-red-950/40"
                  >
                    Slett forespørsel
                  </button>
                </div>
            )}
          </div>
        </article>

        <ConfirmActionModal
            isOpen={confirmDeleteOpen}
            onClose={() => {
              if (deleting) return;
              setConfirmDeleteOpen(false);
            }}
            title="Slett forespørsel?"
            description="Dette fjerner forespørselen permanent."
            confirmText="Slett"
            cancelText="Avbryt"
            danger
            loading={deleting}
            onConfirm={async () => {
              try {
                setDeleting(true);
                await onDelete();
                setConfirmDeleteOpen(false);
              } finally {
                setDeleting(false);
              }
            }}
        />
      </>
  );
}
