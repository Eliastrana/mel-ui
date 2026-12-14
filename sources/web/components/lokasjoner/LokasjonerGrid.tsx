// components/locations/LocationsGrid.tsx
"use client";

import LocationCard from "@/components/lokasjoner/LokasjonerCard";
import { LocationCardData } from "@/components/lokasjoner/types";

export default function LocationsGrid({
  locations,
  showContact,
}: {
  locations: LocationCardData[];
  showContact?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {locations.map((loc) => (
        <LocationCard key={loc._id} location={loc} showContact={showContact} />
      ))}
    </div>
  );
}
