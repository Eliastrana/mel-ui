"use client";

import React from "react";
import { LocationCardData } from "@/components/lokasjoner/types";
import CompactLocationCard from "@/components/lokasjoner/CompactLocationCard";

export default function CompactLocationsGrid({
                                                 locations,
                                                 showContact,
                                             }: {
    locations: LocationCardData[];
    showContact?: boolean;
}) {
    return (
        <div className="grid grid-cols-1 gap-3">
            {locations.map((loc) => (
                <CompactLocationCard key={loc._id} location={loc} showContact={showContact} />
            ))}
        </div>
    );
}