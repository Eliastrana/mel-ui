// components/meloyverse/MeloyverseMap.tsx
import type { CSSProperties } from "react";
import { Map, AdvancedMarker, Marker, type MapMouseEvent } from "@vis.gl/react-google-maps";
import type { Meloymoji, PlacedHouse, HouseDefinition } from "@/app/meloyverse/page";
import MeloymojiPin from "./MeloymojiPin";
import HousePin from "./HousePin";

const MAP_STYLE: CSSProperties = {
  width: "100%",
  height: "100%",
};

type MeloyverseMapProps = {
  center: { lat: number; lng: number };
  mapId?: string;
  placed: Meloymoji[];
  houses: PlacedHouse[];
  availableHouses: HouseDefinition[];
  activePlacementMode: "house" | "me" | null;
  selected: Meloymoji | null;
  onSelect: (m: Meloymoji) => void;
  onMapClick: (ev: MapMouseEvent) => void;
};

export default function MeloyverseMap({
                                        center,
                                        mapId,
                                        placed,
                                        houses,
                                        availableHouses,
                                        activePlacementMode,
                                        selected,
                                        onSelect,
                                        onMapClick,
                                      }: MeloyverseMapProps) {
  return (
      // FULLSCREEN container
      <div className="absolute inset-0 bg-slate-950">
        {/* dekor-overlay (skal ikke fange klikk) */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/60 via-slate-950/20 to-sky-900/60" />

        {/* tekst-banner øverst ved placement-modus */}
        {activePlacementMode && (
            <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center">
              <div className="rounded-full bg-black/75 px-4 py-1 text-xs text-white shadow-lg backdrop-blur">
                {activePlacementMode === "house"
                    ? "Klikk et sted i Meloyverse-kartet for å plassere huset ditt"
                    : "Klikk et sted i Meloyverse-kartet for å velge hvor du vil stå"}
              </div>
            </div>
        )}

        {/* kart */}
        <div className="relative z-10 h-full w-full">
          <Map
              id="meloyverse-map"
              style={MAP_STYLE}
              defaultCenter={center}
              defaultZoom={12}
              mapTypeId={"roadmap" as google.maps.MapTypeId}
              disableDefaultUI={true}
              zoomControl={true}
              streetViewControl={false}
              fullscreenControl={false}
              mapTypeControl={false}
              {...(mapId ? { mapId } : {})}
              onClick={onMapClick}
          >
            {placed.map((m) =>
                mapId ? (
                    <AdvancedMarker
                        key={m.id}
                        position={{ lat: m.meloyverseLat as number, lng: m.meloyverseLng as number }}
                        onClick={() => onSelect(m)}
                    >
                      <div className="relative">
                        {selected?.id === m.id && (
                            <div className="absolute -inset-2 rounded-full bg-sky-400/60 blur-xl opacity-80" />
                        )}
                        <div className="relative">
                          <MeloymojiPin modelUrl={m.meloymojiModelUrl} />
                        </div>
                      </div>
                    </AdvancedMarker>
                ) : (
                    <Marker
                        key={m.id}
                        position={{ lat: m.meloyverseLat as number, lng: m.meloyverseLng as number }}
                        onClick={() => onSelect(m)}
                    />
                ),
            )}

            {houses.map((h) => {
              const def = availableHouses.find((d) => d.id === h.houseId);
              if (!def) return null;

              return mapId ? (
                  <AdvancedMarker key={h.id} position={{ lat: h.lat, lng: h.lng }}>
                    <div className="relative float-slow">
                      <HousePin modelUrl={def.modelUrl} rotationY={def.rotationY} />
                    </div>
                  </AdvancedMarker>
              ) : (
                  <Marker key={h.id} position={{ lat: h.lat, lng: h.lng }} />
              );
            })}
          </Map>
        </div>
      </div>
  );
}
