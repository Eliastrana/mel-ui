// components/locations/HighlightedLocationsSection.tsx
import Link from "next/link";
import sanityClient from "@/SanityClient";
import { HIGHLIGHTED_LOCATIONS_QUERY } from "@/sanity/queries/lokasjoner";
import LocationsGrid from "@/components/lokasjoner/LokasjonerGrid";
import { LocationCardData } from "@/components/lokasjoner/types";

export default async function HighlightedLokasjonerSection() {
  const data = await sanityClient.fetch<{ locations: LocationCardData[] }>(
    HIGHLIGHTED_LOCATIONS_QUERY,
  );

  const locations = data?.locations ?? [];

  return (
    <div className="container mx-auto py-8 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-4xl md:text-6xl mb-6">Turisme</h2>
        <Link
          href="/lokasjoner"
          className="text-gray-600 dark:text-gray-300 hover:underline"
        >
          Alle steder
        </Link>
      </div>

      <LocationsGrid locations={locations} showContact />
    </div>
  );
}
