// components/market/NewListingModal.tsx
"use client";

import AnimatedModal from "@/components/ui/AnimatedModal";
import React, {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  createListing,
  listingCategories,
  listingCategoryLabel,
  listingTypes,
  listingTypeLabel,
  type ListingCategory,
  type ListingType,
} from "@/lib/marketplace";
import { auth } from "@/lib/firebaseClient";
import { onAuthStateChanged, type User } from "firebase/auth";
import Link from "next/link";

type NewListingModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

const STORAGE_KEY = "market_new_listing_draft";

type DraftData = {
  tittel: string;
  beskrivelse: string;
  pris: string;
  type: ListingType;
  kategori: ListingCategory;
  telefon: string;
};

export default function NewListingModal({
  isOpen,
  onClose,
}: NewListingModalProps) {
  const [tittel, setTittel] = useState("");
  const [beskrivelse, setBeskrivelse] = useState("");
  const [pris, setPris] = useState<string>("");
  const [type, setType] = useState<ListingType>("SELGE");
  const [kategori, setKategori] = useState<ListingCategory>("ANNET");
  const [telefon, setTelefon] = useState<string>("");
  const [bildeFil, setBildeFil] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const inputClasses =
    "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm " +
    "focus:border-[#0e6b63] focus:outline-none focus:ring-1 focus:ring-[#0e6b63] " +
    "bg-white text-gray-900 placeholder:text-gray-400 " +
    "dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500";

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  // Les draft fra localStorage når modal åpnes
  useEffect(() => {
    if (!isOpen || !authReady) {
      return;
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;

      const data = JSON.parse(raw) as Partial<DraftData>;

      if (typeof data.tittel === "string") {
        setTittel(data.tittel);
      }
      if (typeof data.beskrivelse === "string") {
        setBeskrivelse(data.beskrivelse);
      }
      if (typeof data.pris === "string") {
        setPris(data.pris);
      }
      if (typeof data.telefon === "string") {
        setTelefon(data.telefon);
      }
      if (data.type && listingTypes.includes(data.type)) {
        setType(data.type);
      }
      if (data.kategori && listingCategories.includes(data.kategori)) {
        setKategori(data.kategori);
      }
    } catch {
      // ignorer korrupt localStorage
    }
  }, [isOpen, authReady]);

  // Lagre draft til localStorage når feltene endres
  useEffect(() => {
    if (!isOpen || !authReady) {
      return;
    }

    const draft: DraftData = {
      tittel,
      beskrivelse,
      pris,
      type,
      kategori,
      telefon,
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // noen ganger disabled / full localStorage – bare ignorer
    }
  }, [tittel, beskrivelse, pris, type, kategori, telefon, isOpen, authReady]);

  const clearDraftStorage = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignorer
    }
  };

  const resetForm = useCallback(() => {
    setTittel("");
    setBeskrivelse("");
    setPris("");
    setType("SELGE");
    setKategori("ANNET");
    setTelefon("");
    setBildeFil(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setFeil(null);
    clearDraftStorage();
  }, [previewUrl]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setBildeFil(null);
      setPreviewUrl(null);
      return;
    }

    const file = fileList[0];

    if (!file.type.startsWith("image/")) {
      setFeil("Filen må være et bilde.");
      return;
    }

    setBildeFil(file);
    setFeil(null);

    const newPreviewUrl = URL.createObjectURL(file);
    setPreviewUrl((old) => {
      if (old) {
        URL.revokeObjectURL(old);
      }
      return newPreviewUrl;
    });
  };

  const handleRemoveImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setBildeFil(null);
    setPreviewUrl(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeil(null);

    if (!tittel.trim()) {
      setFeil("Tittel må fylles ut.");
      return;
    }

    if (!beskrivelse.trim()) {
      setFeil("Beskrivelse må fylles ut.");
      return;
    }

    if (!bildeFil) {
      setFeil("Du må laste opp et bilde.");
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

      await createListing({
        tittel: tittel.trim(),
        beskrivelse: beskrivelse.trim(),
        pris: numeriskPris,
        type,
        kategori,
        bildeFil,
        telefon: telefonVerdi,
      });

      resetForm();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Kunne ikke lagre annonsen. Prøv igjen.";
      setFeil(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      onClose();
    }
  };

  if (!isOpen) {
    return null;
  }

  const renderContent = () => {
    // Auth ikke helt klar enda – liten "loading"-state
    if (!authReady) {
      return (
        <div className="flex flex-col items-center justify-center py-10">
          <p className="text-sm text-gray-600 dark:text-neutral-300">
            Laster inn...
          </p>
        </div>
      );
    }

    // Ikke innlogget: vis login-CTA i stedet for skjema
    if (!currentUser) {
      return (
        <div className="flex flex-col items-start gap-4 py-4">
          <p className="text-sm text-gray-700 dark:text-neutral-200">
            Du må være innlogget for å opprette en annonse.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-[#0e6b63] px-5 py-2 text-sm font-medium text-white shadow-md transition-colors hover:bg-[#0b5a53]"
            >
              Gå til innlogging
            </Link>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-full bg-[#d9ece4] px-5 py-2.5 text-sm font-semibold text-[#0e6b63] transition-colors hover:bg-[#cbe4da] disabled:opacity-60 dark:bg-[#153a37] dark:text-[#7cc4b6]"
            >
              Avbryt
            </button>
          </div>
        </div>
      );
    }

    // Innlogget → vis skjema
    return (
      <>
        {feil && (
          <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
            {feil}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type + tittel */}
          <div className="space-y-3">
            {/* Type annonse */}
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
                placeholder="F.eks. Sofa 3-seter i god stand"
                className={inputClasses}
              />
            </div>
          </div>

          {/* Beskrivelse */}
          <div className="space-y-1">
            <label className="text-sm font-medium">Beskrivelse</label>
            <textarea
              value={beskrivelse}
              onChange={(e) => setBeskrivelse(e.target.value)}
              rows={4}
              placeholder="Beskriv tilstanden, størrelse, hvor den kan hentes osv."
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
              placeholder={
                type === "GI_BORT"
                  ? "La stå tomt for gi bort"
                  : type === "ONSKES_KJOPT"
                    ? "La stå tomt hvis du vil"
                    : "F.eks. 500"
              }
              className={inputClasses}
            />
            <p className="text-xs text-gray-500 dark:text-neutral-400">
              Tomt felt betyr «pris etter avtale» (eller «gis bort» hvis du har
              valgt Gi bort).
            </p>
          </div>

          {/* Telefon (valgfritt) */}
          <div className="space-y-1">
            <label className="text-sm font-medium">
              Telefonnummer (valgfritt)
            </label>
            <input
              type="text"
              value={telefon}
              onChange={(e) => setTelefon(e.target.value)}
              placeholder="F.eks. 900 00 000"
              className={inputClasses}
            />
            <p className="text-xs text-gray-500 dark:text-neutral-400">
              Vises i annonsen slik at andre kan kontakte deg direkte.
            </p>
          </div>

          {/* Stylet bildefelt */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Bilde</label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-gray-600 transition-colors hover:border-[#0e6b63] hover:bg-blue-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-blue-400 dark:hover:bg-neutral-800">
              <span className="mb-1 font-medium">
                Klikk for å laste opp et bilde
              </span>
              <span className="text-xs text-gray-500 dark:text-neutral-400">
                PNG eller JPG, maks ca. 10 MB
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {previewUrl && (
              <div className="mt-2 space-y-2">
                <div className="h-48 overflow-hidden rounded-xl border border-gray-200 dark:border-neutral-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Forhåndsvisning"
                    className="h-full w-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="text-xs bg-red-600 rounded-md px-3 py-1.5 text-white font-medium hover:bg-red-700 transition-colors"
                >
                  Fjern bilde
                </button>
              </div>
            )}
          </div>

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
              {isSubmitting ? "Lagrer..." : "Publiser annonse"}
            </button>
          </div>
        </form>
      </>
    );
  };

  return (
    <AnimatedModal isOpen={isOpen} onClose={handleClose} title="Ny annonse" maxWidthClassName="max-w-lg">
          {renderContent()}
    </AnimatedModal>
  );
}
