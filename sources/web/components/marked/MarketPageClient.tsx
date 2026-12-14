// components/market/MarketPageClient.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  subscribeListings,
  type Listing,
  type ListingType,
  type ListingCategory,
  listingTypeLabel,
  listingCategoryLabel,
  listingTypes,
  listingCategories,
} from "@/lib/marketplace";
import NewListingModal from "./NewListingModal";
import ListingCard from "./ListingCard";
import Button from "@/design-system/ui/Button";
import { useAuth } from "@/components/auth/AuthProvider";

type TypeFilter = ListingType | "ALLE";
type CategoryFilter = ListingCategory | "ALLE";
type Sort = "NYESTE" | "ELDSTE" | "PRIS_LAV" | "PRIS_HOY";

const sortOptions: { value: Sort; label: string }[] = [
  { value: "NYESTE", label: "Nyeste først" },
  { value: "ELDSTE", label: "Eldste først" },
  { value: "PRIS_LAV", label: "Pris: lav til høy" },
  { value: "PRIS_HOY", label: "Pris: høy til lav" },
];

const categoryFilterOptions: { value: CategoryFilter; label: string }[] = [
  { value: "ALLE", label: "Alle kategorier" },
  ...listingCategories.map((c) => ({
    value: c,
    label: listingCategoryLabel[c],
  })),
];

const chip = (on: boolean) =>
  `shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
    on
      ? "border-[#0e6b63] bg-[#0e6b63] text-white dark:border-[#4a9c8e] dark:bg-[#4a9c8e] dark:text-[#091e1d]"
      : "border-[#dde5de] bg-white text-neutral-900 hover:border-[#0e6b63] dark:border-white/10 dark:bg-[#0f2f2d] dark:text-white dark:hover:border-[#4a9c8e]"
  }`;

const field =
  "w-full rounded-full border-0 bg-[#e6eae4] px-4 py-3 text-base text-neutral-900 placeholder:text-[#5e726e] focus:outline-none focus:ring-2 focus:ring-[#0e6b63] dark:bg-[#0f2f2d] dark:text-white dark:placeholder:text-neutral-400";

export default function MarketPageClient() {
  const { user } = useAuth();
  const [annonser, setAnnonser] = useState<Listing[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sok, setSok] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALLE");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALLE");
  const [mineOnly, setMineOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("NYESTE");

  useEffect(() => {
    const unsubscribe = subscribeListings(setAnnonser);
    return () => unsubscribe();
  }, []);

  const filtrerteAnnonser = useMemo(() => {
    const searchLower = sok.trim().toLowerCase();
    const time = (a: Listing) => a.opprettet?.getTime() ?? 0;
    // Listings without a price (gifts, wanted, "etter avtale") go last when sorting on price.
    const price = (a: Listing, missing: number) => (typeof a.pris === "number" ? a.pris : missing);

    return annonser
      .filter((annonse) => {
        if (mineOnly && annonse.eierId !== user?.uid) return false;
        if (typeFilter !== "ALLE" && annonse.type !== typeFilter) return false;
        if (categoryFilter !== "ALLE" && annonse.kategori !== categoryFilter) return false;
        if (searchLower.length === 0) return true;
        return `${annonse.tittel} ${annonse.beskrivelse}`.toLowerCase().includes(searchLower);
      })
      .sort((a, b) => {
        if (sort === "ELDSTE") return time(a) - time(b);
        if (sort === "PRIS_LAV") return price(a, Infinity) - price(b, Infinity) || time(b) - time(a);
        if (sort === "PRIS_HOY") return price(b, -1) - price(a, -1) || time(b) - time(a);
        return time(b) - time(a);
      });
  }, [annonser, sok, typeFilter, categoryFilter, mineOnly, sort, user?.uid]);

  const hasFilters = sok.trim() !== "" || typeFilter !== "ALLE" || categoryFilter !== "ALLE" || mineOnly;
  const resetFilters = () => {
    setSok("");
    setTypeFilter("ALLE");
    setCategoryFilter("ALLE");
    setMineOnly(false);
  };

  const handleOpenNewListing = () => {
    setIsModalOpen(true);
  };

  return (
    <>
      <div>
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="mb-2 text-3xl md:text-5xl">Kjøp, selg og gi bort</h1>
            <p className="max-w-xl text-[#5e726e] dark:text-neutral-400">
              En markedsplass for oss som bor på Meløya. Alt du ser, finner du på øya.
            </p>
          </div>

          <Button onClick={handleOpenNewListing} size="md">
            + Ny annonse
          </Button>
        </div>

        {/* Filters: search, type chips, then category and sorting */}
        <div className="mb-6 flex flex-col gap-3">
          <input
            type="search"
            value={sok}
            onChange={(e) => setSok(e.target.value)}
            placeholder="Søk i annonser"
            aria-label="Søk i annonser"
            className={field}
          />

          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button type="button" onClick={() => { setTypeFilter("ALLE"); setMineOnly(false); }} className={chip(typeFilter === "ALLE" && !mineOnly)}>
              Alle
            </button>
            {user && (
              <button type="button" onClick={() => { setMineOnly((v) => !v); setTypeFilter("ALLE"); }} className={chip(mineOnly)}>
                Mine
              </button>
            )}
            {listingTypes.map((t) => (
              <button key={t} type="button" onClick={() => { setTypeFilter(t); setMineOnly(false); }} className={chip(typeFilter === t && !mineOnly)}>
                {listingTypeLabel[t]}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
              aria-label="Kategori"
              className={`${field} sm:flex-1`}
            >
              {categoryFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sorter" className={`${field} sm:flex-1`}>
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between text-sm text-[#5e726e] dark:text-neutral-400">
            <span>
              {filtrerteAnnonser.length} {filtrerteAnnonser.length === 1 ? "annonse" : "annonser"}
            </span>
            {hasFilters && (
              <button type="button" onClick={resetFilters} className="font-semibold text-[#0e6b63] hover:underline dark:text-[#7cc4b6]">
                Nullstill filtre
              </button>
            )}
          </div>
        </div>

        {/* Grid med annonser */}
        {filtrerteAnnonser.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-12 text-center text-[#5e726e] shadow-sm dark:bg-[#0f2f2d] dark:text-neutral-300">
            <p className="mb-1 text-lg font-bold text-neutral-900 dark:text-white">
              {hasFilters ? "Ingen annonser her." : "Ingen annonser enda."}
            </p>
            <p className="text-sm">
              {hasFilters ? "Prøv å fjerne et filter." : "Vær den første til å legge ut noe med «Ny annonse»."}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtrerteAnnonser.map((annonse) => (
              <ListingCard key={annonse.id} listing={annonse} />
            ))}
          </div>
        )}
      </div>

      <NewListingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
