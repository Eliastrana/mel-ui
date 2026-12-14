"use client";

import { useEffect, useState } from "react";
import { convertImageToBase64, getKey, withImageParams } from "./mapUtils";

export function useMarkerIconCache<
  T extends {
    _id?: string;
    latitude: number;
    longitude: number;
    imageUrl?: string | null;
  },
>(locations: T[], disableCustomPins: boolean) {
  const [iconCache, setIconCache] = useState<Record<string, string>>(
    () => ({}),
  );

  useEffect(() => {
    if (disableCustomPins || locations.length === 0) return;

    let cancelled = false;

    (async () => {
      const next: Record<string, string> = {};

      await Promise.all(
        locations.map(async (loc) => {
          if (!loc.imageUrl) return;
          const thumb = withImageParams(loc.imageUrl, 160, 160);
          const base64 = await convertImageToBase64(thumb);
          if (!base64) return;
          next[getKey(loc)] = base64;
        }),
      );

      if (!cancelled) {
        setIconCache(next);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [locations, disableCustomPins]);

  return disableCustomPins ? {} : iconCache;
}
