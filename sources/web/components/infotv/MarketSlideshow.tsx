// components/infotv/MarketSlideshow.tsx
"use client";

import { useEffect, useState } from "react";
import { subscribeListings, type Listing } from "@/lib/marketplace";
import ListingCard from "@/components/marked/ListingCard";

const SLIDE_DURATION_MS = 15000; // 15 sek per annonse

const MarketSlideshow: React.FC = () => {
  const [annonser, setAnnonser] = useState<Listing[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const unsubscribe = subscribeListings(setAnnonser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (annonser.length <= 1) return;
    const id = setInterval(
      () => setIndex((prev) => (prev + 1) % annonser.length),
      SLIDE_DURATION_MS,
    );
    return () => clearInterval(id);
  }, [annonser.length]);

  if (annonser.length === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-neutral-700 text-sm text-neutral-400">
        Ingen annonser enda.
      </div>
    );
  }

  const current = annonser[index] ?? annonser[0];

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-full max-w-xl">
        <ListingCard listing={current} />
      </div>
    </div>
  );
};

export default MarketSlideshow;
