// components/market/EditListingModal.tsx
"use client";

import AnimatedModal from "@/components/ui/AnimatedModal";
import React, { useEffect, useState, type FormEvent } from "react";
import {
  type Listing,
  listingCategories,
  listingCategoryLabel,
  listingTypes,
  listingTypeLabel,
  type ListingCategory,
  type ListingType,
  updateListing,
} from "@/lib/marketplace";

type EditListingModalProps = {
  isOpen: boolean;
  onClose: () => void;
  listing: Listing | null;
};

export default function EditListingModal({
  isOpen,
  onClose,
  listing,
}: EditListingModalProps) {
  const [tittel, setTittel] = useState("");
  const [beskrivelse, setBeskrivelse] = useState("");
  const [pris, setPris] = useState<string>("");
  const [type, setType] = useState<ListingType>("SELGE");
  const [kategori, setKategori] = useState<ListingCategory>("ANNET");
  const [telefon, setTelefon] = useState<string>("");
  const [feil, setFeil] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!listing || !isOpen) {
      return;
    }
    setTittel(listing.tittel);
    setBeskrivelse(listing.beskrivelse);
    setPris(
      typeof listing.pris === "number" && !Number.isNaN(listing.pris)
        ? String(listing.pris)
        : "",
    );
    setType(listing.type);
    setKategori(listing.kategori);
    setTelefon(listing.telefon ?? "");
    setFeil(null);
  }, [listing, isOpen]);

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!listing) return;

    setFeil(null);

    if (!tittel.trim()) {
      setFeil("Tittel må fylles ut.");
      return;
    }

    if (!beskrivelse.trim()) {
      setFeil("Beskrivelse må fylles ut.");
      return;
    }

    let numeriskPris: number | null = null;

    if (pris.trim().length > 0) {
      const parsed = Number(pris.replace(",", "."));
      if (Number.isNaN(parsed) || parsed < 0) {
        setFeil("Pris må være et positivt tall.");
        return;
      }
      numeriskPris = parsed;
    }

    const telefonTrimmet = telefon.trim();
    const telefonVerdi = telefonTrimmet.length > 0 ? telefonTrimmet : null;

    try {
      setIsSubmitting(true);
      await updateListing({
        id: listing.id,
        tittel: tittel.trim(),
        beskrivelse: beskrivelse.trim(),
        pris: numeriskPris,
        type,
        kategori,
        telefon: telefonVerdi,
      });
      onClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Kunne ikke oppdatere annonsen. Prøv igjen.";
      setFeil(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !listing) {
    return null;
  }

  const inputClasses =
    "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm " +
    "focus:border-[#0e6b63] focus:outline-none focus:ring-1 focus:ring-[#0e6b63] " +
    "bg-white text-gray-900 placeholder:text-gray-400 " +
    "dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500";

  return (
    <AnimatedModal isOpen={isOpen} onClose={handleClose} title="Rediger annonse" maxWidthClassName="max-w-lg">
          {feil && (
            <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
              {feil}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type */}
            <div className="space-y-1">
              <label className="text-sm font-medium">Type annonse</label>
              <div className="flex w-full flex-wrap gap-2">
                {listingTypes.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      type === t
                        ? "border-[#0e6b63] bg-[#0e6b63] text-white"
                        : "border-gray-300 bg-white text-gray-800 hover:border-[#0e6b63] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                    }`}
                  >
                    {listingTypeLabel[t]}
                  </button>
                ))}
              </div>
            </div>

            {/* Tittel */}
            <div className="space-y-1">
              <label className="text-sm font-medium">Tittel</label>
              <input
                type="text"
                value={tittel}
                onChange={(e) => setTittel(e.target.value)}
                className={inputClasses}
              />
            </div>

            {/* Beskrivelse */}
            <div className="space-y-1">
              <label className="text-sm font-medium">Beskrivelse</label>
              <textarea
                value={beskrivelse}
                onChange={(e) => setBeskrivelse(e.target.value)}
                rows={4}
                className={inputClasses}
              />
            </div>

            {/* Kategori */}
            <div className="space-y-1">
              <label className="text-sm font-medium">Kategori</label>
              <div className="flex w-full flex-wrap gap-2">
                {listingCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setKategori(c)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      kategori === c
                        ? "border-[#0e6b63] bg-[#0e6b63] text-white"
                        : "border-gray-300 bg-white text-gray-800 hover:border-[#0e6b63] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                    }`}
                  >
                    {listingCategoryLabel[c]}
                  </button>
                ))}
              </div>
            </div>

            {/* Pris */}
            <div className="space-y-1">
              <label className="text-sm font-medium">Pris (NOK)</label>
              <input
                type="text"
                value={pris}
                onChange={(e) => setPris(e.target.value)}
                className={inputClasses}
              />
              <p className="text-xs text-gray-500 dark:text-neutral-400">
                Tomt felt betyr «pris etter avtale» (eller «gis bort» hvis du
                har valgt Gi bort).
              </p>
            </div>

            {/* Telefon */}
            <div className="space-y-1">
              <label className="text-sm font-medium">
                Telefonnummer (valgfritt)
              </label>
              <input
                type="text"
                value={telefon}
                onChange={(e) => setTelefon(e.target.value)}
                className={inputClasses}
              />
            </div>

            {/* Info om bilde */}
            <p className="text-xs text-gray-500 dark:text-neutral-400">
              Bildet for annonsen kan foreløpig ikke endres her.
            </p>

            {/* Actions */}
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="rounded-full bg-[#d9ece4] px-5 py-2.5 text-sm font-semibold text-[#0e6b63] transition-colors hover:bg-[#cbe4da] disabled:opacity-60 dark:bg-[#153a37] dark:text-[#7cc4b6]"
              >
                Avbryt
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full bg-[#0e6b63] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b5a53] disabled:opacity-60 dark:bg-[#4a9c8e] dark:text-[#091e1d]"
              >
                {isSubmitting ? "Lagrer..." : "Lagre endringer"}
              </button>
            </div>
          </form>
    </AnimatedModal>
  );
}
