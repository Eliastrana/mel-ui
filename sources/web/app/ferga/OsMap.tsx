"use client";

import { useEffect, useState, useCallback, type CSSProperties } from "react";
import {
  APIProvider,
  Map,
  Marker,
  useApiLoadingStatus,
  APILoadingStatus,
} from "@vis.gl/react-google-maps";
import { FALLBACK_CENTER } from "@/components/map/mapUtils";

type Vessel = {
  lat: number;
  lon: number;
  name: string;
  mmsi: number;
  sog?: number | null;
  cog?: number | null;
  msgtime?: string;
};

type OsMapProps = {
  variant?: "page" | "card" | "fill";
};

const REFRESH_MS = 30_000;

const mapContainerStyle: CSSProperties = { width: "100%", height: "100%" };

const mapStyles: google.maps.MapTypeStyle[] = [
  { featureType: "poi", elementType: "all", stylers: [{ visibility: "off" }] },
  {
    featureType: "administrative",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  { featureType: "road", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "transit", elementType: "all", stylers: [{ visibility: "off" }] },
  {
    featureType: "landscape",
    elementType: "geometry.fill",
    stylers: [{ color: "#dfe8d8" }],
  },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#b9d8dc" }] },
];

function OsMapInner({ variant }: OsMapProps & { variant: "page" | "card" | "fill" }) {
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isClient] = useState(() => typeof window !== "undefined");

  const status = useApiLoadingStatus();

  const fetchPositions = useCallback(async () => {
    try {
      setError(null);
      // OBS: bruk riktig path – denne må matche filen din i app/api/...
      const res = await fetch("/api/os-positions", { cache: "no-store" });

      if (!res.ok) throw new Error(`Status ${res.status}`);

      const data = (await res.json()) as { vessels: Vessel[] };
      setVessels(Array.isArray(data.vessels) ? data.vessels : []);
    } catch (e) {
      console.error("[FERRY] Error in fetchPositions:", e);
      setError("Kunne ikke hente fergeposisjoner");
    }
  }, []);

  useEffect(() => {
    if (!isClient) return;
    fetchPositions();
    const id = setInterval(fetchPositions, REFRESH_MS);
    return () => clearInterval(id);
  }, [isClient, fetchPositions]);

  const fill = variant === "fill";
  const heightClass = variant === "page" ? "h-screen md:h-[70vh]" : "h-full";

  if (
      !isClient ||
      status === APILoadingStatus.LOADING ||
      status === APILoadingStatus.NOT_LOADED
  ) {
    return (
        <div className={`flex ${heightClass} w-full items-center justify-center rounded-none md:rounded-xl border border-slate-700 text-slate-300`}>
          Laster kart...
        </div>
    );
  }

  if (status === APILoadingStatus.FAILED) {
    return (
        <div className={`flex ${heightClass} w-full items-center justify-center rounded-none md:rounded-xl border border-red-500/40 text-red-400`}>
          Klarte ikke å laste Google Maps
        </div>
    );
  }

  if (error && !fill) {
    return (
        <div className={`flex ${heightClass} w-full items-center justify-center rounded-none md:rounded-xl border border-red-500/40 text-red-400`}>
          {error}
        </div>
    );
  }

  if (vessels.length === 0 && !fill) {
    return (
        <div className={`flex ${heightClass} w-full items-center justify-center rounded-none md:rounded-xl border border-slate-700 text-slate-300`}>
          Laster ferjer...
        </div>
    );
  }

  // Center på første båt (OS) eller bare første i lista
  const first = vessels[0];
  const center = first ? { lat: first.lat, lng: first.lon } : FALLBACK_CENTER;

  const boatIcon: google.maps.Icon = {
    url: "/boaticon.png",
    scaledSize: new google.maps.Size(50, 50),
    origin: new google.maps.Point(0, 0),
    anchor: new google.maps.Point(20, 20),
  };

  // Eksempel: annet ikon for båt #2 (valgfritt)
  const boatIcon2: google.maps.Icon = {
    url: "/kruse.png", // legg en annen fil i /public om du vil
    scaledSize: new google.maps.Size(60, 35),
    origin: new google.maps.Point(0, 0),
    anchor: new google.maps.Point(18, 18),
  };

  return (
      <div className={`${heightClass} w-full overflow-hidden ${fill ? "" : "rounded-none md:rounded-xl shadow-lg"}`}>
        <Map
            style={mapContainerStyle}
            defaultZoom={13}
            defaultCenter={center}
            disableDefaultUI
            zoomControl={!fill}
            gestureHandling={fill ? "greedy" : undefined}
            styles={mapStyles}
        >
          {vessels.map((v, idx) => (
              <Marker
                  key={v.mmsi}
                  position={{ lat: v.lat, lng: v.lon }}
                  icon={idx === 0 ? boatIcon : boatIcon2} // eller alltid boatIcon
                  clickable={false}
              />
          ))}
        </Map>
      </div>
  );
}

export default function OsMap({ variant = "page" }: OsMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
  return (
      <APIProvider apiKey={apiKey}>
        <OsMapInner variant={variant} />
      </APIProvider>
  );
}
