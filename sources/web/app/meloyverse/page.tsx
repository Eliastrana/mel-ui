// app/meloyverse/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/firebaseClient";
import {
  collection,
  onSnapshot,
  query,
  where,
  addDoc,
  serverTimestamp,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { useAuth } from "@/components/auth/AuthProvider";
import MeloymojiViewer from "@/components/profile/MeloymojiViewer";
import { upsertPublicUser } from "@/lib/publicUsers";

// Google Maps (vis.gl)
import {
  APIProvider,
  useApiLoadingStatus,
  APILoadingStatus,
  type MapMouseEvent,
} from "@vis.gl/react-google-maps";
import MeloyverseMap from "@/components/meloyverse/MeloyverseMap";

/* ──────────────────────────────────────────────────────────────
   Typer
   ────────────────────────────────────────────────────────────── */

export type Meloymoji = {
  id: string;
  displayName: string;
  meloymojiModelUrl: string;
  meloyverseLat: number | null;
  meloyverseLng: number | null;
};

export type HouseDefinition = {
  id: string;
  name: string;
  modelUrl: string;
  description?: string;
  imageUrl?: string;
  rotationY?: number;
};

export type PlacedHouse = {
  id: string;
  ownerId: string;
  houseId: string;
  lat: number;
  lng: number;
};

/* ──────────────────────────────────────────────────────────────
   Data-mapping
   ────────────────────────────────────────────────────────────── */

function toMeloymoji(
    docSnap: QueryDocumentSnapshot<DocumentData>,
): Meloymoji | null {
  const v = docSnap.data();
  const url = v.meloymojiModelUrl as string | null | undefined;
  if (!url || typeof url !== "string") return null;

  const lat = v.meloyverseLat as number | null | undefined;
  const lng = v.meloyverseLng as number | null | undefined;

  return {
    id: docSnap.id,
    displayName: (v.displayName as string | null) ?? "Uten navn",
    meloymojiModelUrl: url,
    meloyverseLat: typeof lat === "number" ? lat : null,
    meloyverseLng: typeof lng === "number" ? lng : null,
  };
}

function toPlacedHouse(
    docSnap: QueryDocumentSnapshot<DocumentData>,
): PlacedHouse | null {
  const v = docSnap.data();
  const lat = v.lat as number | null | undefined;
  const lng = v.lng as number | null | undefined;
  const ownerId = v.ownerId as string | null | undefined;
  const houseId = v.houseId as string | null | undefined;

  if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      typeof ownerId !== "string" ||
      typeof houseId !== "string"
  ) {
    return null;
  }

  return {
    id: docSnap.id,
    ownerId,
    houseId,
    lat,
    lng,
  };
}

/* ──────────────────────────────────────────────────────────────
   Konstanter
   ────────────────────────────────────────────────────────────── */

// Område rundt Meløy – kan justeres
const DEFAULT_CENTER = {
  lat: 66.82816336180439,
  lng: 13.404213369213743,
};

// Hus som er tilgjengelige å plassere
const AVAILABLE_HOUSES: HouseDefinition[] = [
  {
    id: "meloy-house-1",
    name: "Meløy-huset",
    modelUrl: "/3dmodels/lowpoly_house.glb",
    description: "Lita digital hytte i Meloyverse.",
    imageUrl: "/images/houses/meloyhuset.png",
    rotationY: Math.PI, // f.eks. front mot kamera
  },
  {
    id: "meloy-house-2",
    name: "Murhus",
    modelUrl: "/3dmodels/lowpoly_urban_house.glb",
    description: "Lita digital hytte i Meloyverse.",
    imageUrl: "/images/houses/murhuset.png",
    rotationY: 0, // f.eks. ingen rotasjon
  },
];

/* ──────────────────────────────────────────────────────────────
   Page
   ────────────────────────────────────────────────────────────── */

export default function MeloyversePage() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
  const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "";

  if (!apiKey) {
    return (
        <main className="px-4 py-24">
          <h1 className="mb-3 text-3xl font-bold">Meloyverse</h1>
          <p className="text-red-600 dark:text-red-400">
            Mangler{" "}
            <code className="font-mono">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code>.
            Sett denne i <code>.env</code> før du bruker Meloyverse-kartet.
          </p>
        </main>
    );
  }

  return (
      <APIProvider apiKey={apiKey}>
        <MeloyverseInner mapId={mapId || undefined} />
      </APIProvider>
  );
}

function MeloyverseInner({ mapId }: { mapId?: string }) {
  const { user } = useAuth();
  const [meloymojies, setMeloymojies] = useState<Meloymoji[]>([]);
  const [loading, setLoading] = useState(true);

  const [placingMe, setPlacingMe] = useState(false);
  const [selected, setSelected] = useState<Meloymoji | null>(null);

  // Hus-state
  const [houses, setHouses] = useState<PlacedHouse[]>([]);
  const [selectedHouseId, setSelectedHouseId] = useState<string | null>(null);
  const [placingHouse, setPlacingHouse] = useState(false);

  // Minimer venstre panel (modal)
  const [leftPanelMinimized, setLeftPanelMinimized] = useState(false);

  const status = useApiLoadingStatus();
  const [isClient] = useState(() => typeof window !== "undefined");

  useEffect(() => {
    const base = collection(db, "publicUsers");
    const q = query(base, where("meloymojiModelUrl", ">", ""));

    const unsub = onSnapshot(
        q,
        (snap) => {
          const list = snap.docs
              .map(toMeloymoji)
              .filter((x): x is Meloymoji => x !== null);
          setMeloymojies(list);
          setLoading(false);
        },
        (err) => {
          console.error("Kunne ikke laste Meløymojier:", err);
          setLoading(false);
        },
    );

    return () => unsub();
  }, []);

  // Abonner på plasserte hus
  useEffect(() => {
    const colRef = collection(db, "meloyverseHouses");
    const unsub = onSnapshot(
        colRef,
        (snap) => {
          const list = snap.docs
              .map(toPlacedHouse)
              .filter((x): x is PlacedHouse => x !== null);
          setHouses(list);
        },
        (err) => {
          console.error("Kunne ikke laste hus:", err);
        },
    );

    return () => unsub();
  }, []);

  const meId = user?.uid ?? null;
  const iAmInList = !!meId && meloymojies.some((m) => m.id === meId);

  const placed = meloymojies.filter(
      (m) => m.meloyverseLat !== null && m.meloyverseLng !== null,
  );
  const unplaced = meloymojies.filter(
      (m) => m.meloyverseLat === null || m.meloyverseLng === null,
  );

  const center = DEFAULT_CENTER;

  const handleMapClick = async (ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (!latLng || !user) return;

    const lat = latLng.lat;
    const lng = latLng.lng;

    // 1) Hvis vi er i "place house"-modus
    if (placingHouse && selectedHouseId) {
      try {
        await addDoc(collection(db, "meloyverseHouses"), {
          ownerId: user.uid,
          houseId: selectedHouseId,
          lat,
          lng,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.error("Kunne ikke plassere hus:", err);
        alert("Kunne ikke plassere hus. Prøv igjen.");
      } finally {
        setPlacingHouse(false);
      }
      return;
    }

    // 2) Hvis vi er i "place me"-modus
    if (!placingMe) return;

    // Optimistisk UI-oppdatering
    setMeloymojies((prev) =>
        prev.map((m) =>
            m.id === user.uid
                ? { ...m, meloyverseLat: lat, meloyverseLng: lng }
                : m,
        ),
    );

    try {
      await upsertPublicUser(user.uid, {
        meloyverseLat: lat,
        meloyverseLng: lng,
      });
    } catch (err) {
      console.error("Kunne ikke lagre Meloyverse-posisjon:", err);
      alert("Kunne ikke lagre posisjon. Prøv igjen.");
    } finally {
      setPlacingMe(false);
    }
  };

  // Laste-status for Maps
  if (
      !isClient ||
      status === APILoadingStatus.NOT_LOADED ||
      status === APILoadingStatus.LOADING
  ) {
    return (
        <main className="px-4 py-24">
          <h1 className="mb-3 text-3xl font-bold">Meloyverse</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Laster kartet…
          </p>
        </main>
    );
  }

  if (status === APILoadingStatus.FAILED) {
    return (
        <main className="px-4 py-24">
          <h1 className="mb-3 text-3xl font-bold">Meloyverse</h1>
          <p className="text-red-600 dark:text-red-400">
            Klarte ikke å laste Google Maps. Sjekk API-nøkkel og nettverk.
          </p>
        </main>
    );
  }

  const activePlacementMode: "house" | "me" | null = placingHouse
      ? "house"
      : placingMe
          ? "me"
          : null;

  return (
      <main className="fixed inset-0 overflow-hidden bg-black">
        {/* Kartet som bakgrunn (fullscreen) */}
        <MeloyverseMap
            center={center}
            mapId={mapId}
            placed={placed}
            houses={houses}
            availableHouses={AVAILABLE_HOUSES}
            activePlacementMode={activePlacementMode}
            selected={selected}
            onSelect={setSelected}
            onMapClick={handleMapClick}
        />

        {/* UI-lag oppå kartet */}
        <div className="pointer-events-none absolute inset-0 z-40 !text-slate-50">
          {/* VENSTRE PANEL (minimert/åpen) */}
          {user && (
              <>
                {leftPanelMinimized ? (
                    <div className="pointer-events-auto absolute left-4 bottom-4 z-50">
                      <button
                          type="button"
                          onClick={() => setLeftPanelMinimized(false)}
                          className="rounded-full border border-slate-800/80 bg-slate-950/80 px-4 py-2 text-xs text-slate-100 shadow-[0_20px_60px_rgba(15,23,42,0.7)] backdrop-blur-xl hover:border-slate-600"
                      >
                        Åpne meny
                      </button>
                    </div>
                ) : (
                    <div className="pointer-events-auto absolute left-4 bottom-4 z-50 w-[min(420px,calc(100vw-2rem))]">
                      <div className="max-h-[55svh] overflow-auto rounded-3xl border border-slate-800/80 bg-slate-950/80 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.7)] backdrop-blur-xl">
                        {/* Rad: Plasser meg + Minimer */}
                        {user && iAmInList && (
                            <div className="mb-4 flex items-center justify-between gap-2">
                              <div className="relative inline-flex">
                                <div
                                    aria-hidden="true"
                                    className="absolute -inset-1 rounded-full bg-gradient-to-r from-sky-400 via-blue-400 to-sky-300 opacity-60 blur-md"
                                />
                                <div className="relative rounded-full bg-gradient-to-r from-sky-400 via-blue-400 to-sky-300 p-[1.5px]">
                                  <button
                                      type="button"
                                      onClick={() => {
                                        setPlacingMe((v) => !v);
                                        setPlacingHouse(false);
                                      }}
                                      className="rounded-full bg-black/80 px-4 py-2 text-xs text-white backdrop-blur hover:bg-black/90 md:text-sm"
                                  >
                                    {placingMe
                                        ? "Klikk i kartet for å plassere deg"
                                        : "Plasser Meløymojien min"}
                                  </button>
                                </div>
                              </div>

                              <button
                                  type="button"
                                  onClick={() => setLeftPanelMinimized(true)}
                                  className="rounded-full border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs text-slate-200 hover:border-slate-500"
                                  aria-label="Minimer meny"
                                  title="Minimer"
                              >
                                Minimer
                              </button>
                            </div>
                        )}

                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-slate-50">
                            Tilgjengelige hus
                          </h3>

                          <Link
                              href="/user"
                              className="text-xs text-slate-300 underline"
                          >
                            Profil
                          </Link>
                        </div>

                        <p className="mb-3 text-xs">
                          Velg et hus, så klikker du i kartet der du vil at det skal
                          stå.
                        </p>

                        <div className="flex flex-col gap-3">
                          {AVAILABLE_HOUSES.map((house) => {
                            const isActive =
                                placingHouse && selectedHouseId === house.id;
                            return (
                                <button
                                    key={house.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedHouseId(house.id);
                                      setPlacingHouse(true);
                                      setPlacingMe(false);
                                    }}
                                    className={`flex items-center gap-3 rounded-2xl border px-3 py-2 text-left transition hover:border-sky-400 hover:bg-sky-900/30 ${
                                        isActive
                                            ? "border-sky-500 bg-sky-900/40"
                                            : "border-slate-700 bg-slate-900/60"
                                    }`}
                                >
                                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-800/80">
                                    {house.imageUrl ? (
                                        <img
                                            src={house.imageUrl}
                                            alt={house.name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-[11px]">
                                          3D-hus
                                        </div>
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    <p className="text-sm font-medium ">
                                      {house.name}
                                    </p>
                                    {house.description && (
                                        <p className="line-clamp-2 text-xs">
                                          {house.description}
                                        </p>
                                    )}
                                    {isActive && (
                                        <p className="mt-1 text-[11px] font-medium text-sky-300">
                                          Klikk i kartet for å plassere dette huset
                                        </p>
                                    )}
                                  </div>
                                </button>
                            );
                          })}
                        </div>

                        {/* Unplaced */}
                        {!loading && unplaced.length > 0 && (
                            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                              <p className="mb-1 text-xs font-medium ">
                                Uten plassering:
                              </p>
                              <p className="text-xs">
                                {unplaced.map((m) => m.displayName).join(", ")}
                              </p>
                            </div>
                        )}
                      </div>
                    </div>
                )}
              </>
          )}

          {/* BOTTOM RIGHT: VALGT MELØYMOJI */}
          {selected && (
              <div className="pointer-events-auto absolute right-4 bottom-4 z-50 w-[min(420px,calc(100vw-2rem))]">
                <div className="rounded-3xl border border-slate-800/80 bg-slate-950/80 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.7)] backdrop-blur-xl">
                  <p className="mb-2 text-sm text-slate-200">
                    Du ser nå på{" "}
                    <span className="font-semibold">{selected.displayName}</span> sin
                    Meløymoji:
                  </p>
                  <div className="mx-auto w-full max-w-md">
                    <MeloymojiViewer modelUrl={selected.meloymojiModelUrl} />
                  </div>

                  <div className="mt-3 flex justify-end">
                    <button
                        type="button"
                        onClick={() => setSelected(null)}
                        className="rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1 text-xs text-slate-200 hover:border-slate-500"
                    >
                      Lukk
                    </button>
                  </div>
                </div>
              </div>
          )}
        </div>
      </main>
  );
}
