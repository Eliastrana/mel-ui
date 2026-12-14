"use client";

import React, { useCallback, useMemo, useState, type CSSProperties, useEffect } from "react";
import {
  Map,
  Marker,
  useApiLoadingStatus,
  APILoadingStatus,
  useMap,
} from "@vis.gl/react-google-maps";

import { SearchResult } from "@/components/chatbot/types";
import LocationSheet from "./LocationSheet";
import {
  FALLBACK_CENTER,
  generateCustomIcon,
  getKey,
  isWithCoords,
  mapStyles,
} from "./mapUtils";
import { useMarkerIconCache } from "./useMarkerIconCache";
import { LocationCardData } from "@/components/lokasjoner/types";

type MapItem = (LocationCardData | SearchResult) & {
  latitude?: number;
  longitude?: number;
  imageUrl?: string | null;
};

type LocationWithCoords = MapItem & { latitude: number; longitude: number };

const mapContainerStyle: CSSProperties = { width: "100%", height: "100%" };

function AutoFitBounds({
                         locations,
                         enabled,
                         padding = 90,
                       }: {
  locations: LocationWithCoords[];
  enabled?: boolean;
  padding?: number | { top: number; right: number; bottom: number; left: number };
}) {
  const map = useMap();

  useEffect(() => {
    if (!enabled) return;
    if (!map) return;
    if (!locations?.length) return;

    const bounds = new google.maps.LatLngBounds();
    for (const loc of locations) {
      bounds.extend({ lat: loc.latitude, lng: loc.longitude });
    }

    // If only one marker: pan + set a nice zoom
    if (locations.length === 1) {
      const only = locations[0];
      map.panTo({ lat: only.latitude, lng: only.longitude });
      map.setZoom(14);
      return;
    }

    // Fit all markers (this animates nicely by default)
    // google supports padding as number or object (depending on version).
    try {
      map.fitBounds(bounds, padding);
    } catch {
      // fallback: fit without padding
      map.fitBounds(bounds);
    }
  }, [map, locations, enabled, padding]);

  return null;
}

export default function InnerMap({
                                   locations,
                                   centerOverride,
                                   initialZoom = 12,
                                   autoSelectFirst = false,
                                   disableCustomPins = false,

                                   // NEW:
                                   autoFitBounds = false,
                                   fitPadding,
                                 }: {
  locations: MapItem[];
  centerOverride?: { lat: number; lng: number };
  initialZoom?: number;
  autoSelectFirst?: boolean;
  disableCustomPins?: boolean;

  autoFitBounds?: boolean;
  fitPadding?: number | { top: number; right: number; bottom: number; left: number };
}) {
  const status = useApiLoadingStatus();

  const validLocations = useMemo(
      () => locations.filter(isWithCoords) as LocationWithCoords[],
      [locations],
  );

  const first = validLocations[0];

  const defaultCenter = centerOverride ?? {
    lat: first?.latitude ?? FALLBACK_CENTER.lat,
    lng: first?.longitude ?? FALLBACK_CENTER.lng,
  };

  const [selectedLocation, setSelectedLocation] =
      useState<LocationWithCoords | null>(() => {
        if (!autoSelectFirst) return null;
        return first ?? null;
      });

  const iconCache = useMarkerIconCache(validLocations, disableCustomPins);
  const onMapClick = useCallback(() => setSelectedLocation(null), []);

  if (status === APILoadingStatus.NOT_LOADED || status === APILoadingStatus.LOADING) {
    return <p>Loading map…</p>;
  }
  if (status === APILoadingStatus.FAILED) {
    return <p className="text-red-600">Error loading map.</p>;
  }

  return (
      <div className="w-full h-full relative">
        <Map
            style={mapContainerStyle}
            defaultZoom={initialZoom}
            defaultCenter={defaultCenter}
            styles={mapStyles}
            disableDefaultUI
            zoomControl
            onClick={onMapClick}
        >
          {/* NEW: auto travel to relevant area */}
          <AutoFitBounds
              locations={validLocations}
              enabled={autoFitBounds}
              padding={fitPadding ?? 90}
          />

          {validLocations.map((loc) => {
            const key = getKey(loc);
            const iconUrl =
                !disableCustomPins && iconCache[key]
                    ? generateCustomIcon(iconCache[key])
                    : undefined;

            return (
                <Marker
                    key={key}
                    position={{ lat: loc.latitude, lng: loc.longitude }}
                    onClick={() => setSelectedLocation(loc)}
                    icon={
                      iconUrl
                          ? {
                            url: iconUrl,
                            scaledSize: new window.google.maps.Size(50, 70),
                            anchor: new window.google.maps.Point(25, 55),
                          }
                          : undefined
                    }
                />
            );
          })}
        </Map>

        {selectedLocation && (
            <LocationSheet
                selected={selectedLocation}
                onClose={() => setSelectedLocation(null)}
            />
        )}
      </div>
  );
}