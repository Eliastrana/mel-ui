// components/map/LocationSheet.tsx
"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { withImageParams } from "./mapUtils";

type SheetLocation = {
  title?: string;
  slug?: string | null;
  description?: string;
  imageUrl?: string | null;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  link?: string;
};

export default function LocationSheet({
  selected,
  onClose,
}: {
  selected: SheetLocation;
  onClose: () => void;
}) {
  return (
    <div
      className="absolute bottom-4 left-4 overflow-y-auto w-[calc(100%-2rem)] md:w-96 md:h-[32rem] h-80 bg-white text-neutral-950 dark:bg-neutral-900 dark:text-neutral-100 rounded-2xl shadow-xl overflow-hidden flex flex-col animate-slide-up"
      role="dialog"
      aria-label={selected.title ?? "Location"}
    >
      <div className="flex items-center justify-between p-4 border-b shrink-0">
        <h2 className="text-lg md:text-2xl">
          {selected.title ?? "Uten tittel"}
        </h2>
        <button
          aria-label="Close panel"
          className="p-1 hover:opacity-75"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>

      {selected.imageUrl ? (
        <Image
          src={withImageParams(selected.imageUrl, 1000, 600)}
          alt={selected.title || "Location image"}
          width={1000}
          height={600}
          className="w-full h-40 md:h-56 object-cover shrink-0"
          priority
        />
      ) : (
        <div className="w-full h-40 md:h-56 flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
          No image
        </div>
      )}

      <div className="p-4 space-y-3 text-sm md:text-base flex-1">
        {selected.description && <p>{selected.description}</p>}

        {selected.contactPerson && (
          <div>
            <h3 className="font-medium">Kontaktperson</h3>
            <p>{selected.contactPerson}</p>
          </div>
        )}

        <div className="grid gap-1">
          {selected.phone && (
            <a href={`tel:${selected.phone}`} className="hover:underline">
              📱 {selected.phone}
            </a>
          )}
          {selected.email && (
            <a href={`mailto:${selected.email}`} className="hover:underline">
              ✉️ {selected.email}
            </a>
          )}
          {selected.address && <p>{selected.address}</p>}
        </div>

        <div className="border-t pt-3 flex flex-col gap-2">
          {selected.link && (
            <a
              href={selected.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-blue-600 hover:underline"
            >
              Besøk&nbsp;nettside ↗︎
            </a>
          )}

          {selected.slug && (
            <a
              href={`/lokasjoner/${selected.slug}`}
              className="inline-block text-blue-600 hover:underline"
            >
              Se detaljside →
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
