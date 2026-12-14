// components/locations/LocationsSection.tsx
"use client";

import React, { useMemo, useState } from "react";
import type { Kategori } from "@/types/sanity";
import { LocationCardData } from "@/components/lokasjoner/types";
import LocationsGrid from "@/components/lokasjoner/LokasjonerGrid";

export default function LocationsSection({
  locations,
  categories = [],
  showContact = true,
}: {
  locations: LocationCardData[];
  categories: Kategori[];
  showContact?: boolean;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const usedCategories = useMemo(() => {
    const titles = new Set(
      locations.map((l) => l.kategori?.title).filter(Boolean) as string[],
    );
    return categories.filter((c) => titles.has(c.title));
  }, [locations, categories]);

  const filteredLocations = useMemo(() => {
    return selectedCategory
      ? locations.filter((l) => l.kategori?.title === selectedCategory)
      : locations;
  }, [locations, selectedCategory]);

  return (
    <div>
      <div className="flex gap-2 mb-6 overflow-x-auto">
        <button
          className={`px-4 py-2 rounded-lg whitespace-nowrap ${
            selectedCategory === null
              ? "bg-[#0e6b63] text-white dark:bg-white dark:text-black"
              : "bg-gray-200 text-gray-700 dark:bg-[#0f2f2d] dark:text-gray-200"
          }`}
          onClick={() => setSelectedCategory(null)}
        >
          Alle
        </button>

        {usedCategories.map((category) => (
          <button
            key={category._id}
            className={`px-4 py-2 rounded-lg whitespace-nowrap ${
              selectedCategory === category.title
                ? "bg-[#0e6b63] text-white dark:bg-white dark:text-black"
                : "bg-gray-200 text-gray-700 dark:bg-[#0f2f2d] dark:text-gray-200"
            }`}
            onClick={() => setSelectedCategory(category.title)}
          >
            {category.title}
          </button>
        ))}
      </div>

      <LocationsGrid locations={filteredLocations} showContact={showContact} />
    </div>
  );
}
