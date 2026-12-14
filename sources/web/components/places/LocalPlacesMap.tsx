// components/places/LocalPlacesMap.tsx
"use client";

import { useEffect, useState, useMemo } from "react";
import {
  APIProvider,
  Map,
  Marker,
  useMap,
  useApiLoadingStatus,
  APILoadingStatus,
} from "@vis.gl/react-google-maps";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  subscribeLocalPlaces,
  createLocalPlace,
  type LocalPlace,
  updateLocalPlace,
  deleteLocalPlace,
} from "@/lib/localPlaces";
import Comments from "@/components/util/Comments";

type LatLng = { lat: number; lng: number };

const DEFAULT_CENTER: LatLng = {
  lat: 66.82816336180439,
  lng: 13.404213369213743,
};

const MAP_STYLE: React.CSSProperties = {
  width: "100%",
  height: "100%",
};

// Simple HTML-escape for SVG text

const escapeForSvg = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function createLabelIcon(name: string): {
  url: string;
  width: number;
  height: number;
} {
  const trimmed = name.trim() || "Uten navn";

  const fontSize = 12;
  const paddingX = 20;
  const charWidth = 5;
  const maxWidth = 220;

  const textWidth = trimmed.length * charWidth;
  const rectWidth = Math.min(maxWidth, textWidth + paddingX * 2);

  const rectHeight = 22;
  const radius = rectHeight / 2;
  const triangleHeight = 8;

  const svgWidth = rectWidth;
  const svgHeight = rectHeight + triangleHeight;
  const centerX = rectWidth / 2;

  const safeText = escapeForSvg(trimmed);

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}">
  <defs>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1" stdDeviation="2" flood-color="rgba(0,0,0,0.6)" />
    </filter>
  </defs>
  <g filter="url(#shadow)">
    <rect
      x="0"
      y="0"
      rx="${radius}"
      ry="${radius}"
      width="${rectWidth}"
      height="${rectHeight}"
      fill="#000000"
      fill-opacity="0.65"
    />
    <polygon
      points="
        ${centerX - 7},${rectHeight}
        ${centerX + 7},${rectHeight}
        ${centerX},${rectHeight + triangleHeight}
      "
      fill="#000000"
      fill-opacity="0.65"
    />
    <text
      x="${centerX}"
      y="${rectHeight / 2 + fontSize / 2 - 1}"
      text-anchor="middle"
      font-family="system-ui,-apple-system,BlinkMacSystemFont,'SF Pro Text',sans-serif"
      font-size="${fontSize}"
      fill="#ffffff">
      ${safeText}
    </text>
  </g>
</svg>`;

  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    width: svgWidth,
    height: svgHeight,
  };
}

/**
 * Outer wrapper – provides the Google Maps API context.
 */
export default function LocalPlacesMap() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

  if (!apiKey) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black text-red-400">
        Mangler NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
      <LocalPlacesMapInner />
    </APIProvider>
  );
}

/**
 * Inner component – assumes it runs inside an APIProvider.
 */
function LocalPlacesMapInner() {
  const { user } = useAuth();
  const [places, setPlaces] = useState<LocalPlace[]>([]);
  const [isClient] = useState(() => typeof window !== "undefined");
  const [modalOpen, setModalOpen] = useState(false);
  const [initialPoint, setInitialPoint] = useState<LatLng | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<LocalPlace | null>(null);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const status = useApiLoadingStatus();
  const map = useMap("local-places-map");

  useEffect(() => {
    const unsub = subscribeLocalPlaces(setPlaces);
    return () => unsub();
  }, []);

  const mapOptions = useMemo(
    () => ({
      mapTypeId: "satellite" as google.maps.MapTypeId,
      disableDefaultUI: true,
      zoomControl: true,
    }),
    [],
  );

  const handleAddPlaceClick = () => {
    if (!user) return;

    const center = map?.getCenter();
    const pt: LatLng = center
      ? { lat: center.lat(), lng: center.lng() }
      : DEFAULT_CENTER;

    setInitialPoint(pt);
    setModalOpen(true);
  };

  // Loading / error states (mirrors old isLoaded/loadError behaviour)
  if (
    !isClient ||
    status === APILoadingStatus.NOT_LOADED ||
    status === APILoadingStatus.LOADING
  ) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black text-neutral-200">
        Laster kart...
      </div>
    );
  }

  if (status === APILoadingStatus.FAILED) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black text-red-400">
        Klarte ikke å laste Google Maps
      </div>
    );
  }

  const center = DEFAULT_CENTER;

  const isOwner =
    !!user &&
    !!selectedPlace &&
    "eierId" in selectedPlace &&
    user.uid === selectedPlace.eierId;

  return (
    <div className="fixed inset-0 z-[60] bg-black overflow-hidden">
      <Map
        id="local-places-map"
        style={MAP_STYLE}
        defaultCenter={center}
        defaultZoom={13}
        {...mapOptions}
      >
        {places.map((place) => {
          const icon = createLabelIcon(place.navn);

          return (
            <Marker
              key={place.id}
              position={{ lat: place.lat, lng: place.lng }}
              onClick={() => {
                setSelectedPlace(place);
                setCommentsOpen(false);
              }}
              icon={{
                url: icon.url,
                // anchor at bottom-center so the little arrow tip sits on the exact location
                anchor: new google.maps.Point(icon.width / 2, icon.height),
                scaledSize: new google.maps.Size(icon.width, icon.height),
              }}
            />
          );
        })}
      </Map>

      {/* Top-left controls */}
      <div className="pointer-events-none absolute left-4 top-4 z-[70] flex gap-2">
        <Link
          href="/"
          className="pointer-events-auto rounded-full bg-black/70 px-4 py-2 text-sm text-white backdrop-blur hover:bg-black/90"
        >
          ← Tilbake
        </Link>

        {user && (
          <div className="pointer-events-auto relative inline-flex">
            {/* Glow border layer */}
            <div
              aria-hidden="true"
              className="absolute -inset-1 rounded-full bg-gradient-to-r from-sky-400 via-blue-400 to-sky-300 opacity-60 blur-md animate-pulse"
            />
            {/* Actual bordered button */}
            <div className="relative rounded-full bg-gradient-to-r from-sky-400 via-blue-400 to-sky-300 p-[1.5px]">
              <button
                type="button"
                onClick={handleAddPlaceClick}
                className="rounded-full bg-black/80 px-4 py-2 text-sm text-white backdrop-blur hover:bg-black/90"
              >
                Legg til stedsnavn
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Beskrivelse-popup når man trykker på et stedsnavn */}
      {selectedPlace && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[70] flex justify-center px-4">
          <div className="pointer-events-auto max-w-md rounded-2xl bg-black/80 p-4 text-white shadow-xl backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-xl font-semibold">
                    {selectedPlace.navn}
                  </h2>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlace(null);
                      setCommentsOpen(false);
                    }}
                    className="ml-2 rounded-full p-1 text-xs hover:bg-white/10"
                  >
                    ✕
                  </button>
                </div>

                <p className="mt-1 leading-relaxed !text-white whitespace-pre-line">
                  {selectedPlace.beskrivelse}
                </p>

                {/* Actions */}
                <div className="mt-3 flex items-center justify-between gap-3">
                  {/* Venstre – rediger/slett for eier */}
                  <div className="flex gap-2">
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditOpen(true)}
                          className="rounded-full border border-white/40 px-3 py-1 text-xs hover:bg-white/10"
                        >
                          Rediger
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteOpen(true)}
                          className="rounded-full border border-red-400/60 px-3 py-1 text-xs text-red-200 hover:bg-red-500/20"
                        >
                          Slett
                        </button>
                      </>
                    )}
                  </div>

                  {/* Høyre – kommentarer */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setCommentsOpen(true)}
                      className="rounded-full border border-white/40 px-3 py-1 text-xs hover:bg-white/10"
                    >
                      Åpne kommentarer
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal for nytt stedsnavn */}
      {modalOpen && (
        <NewPlaceModal
          initialPoint={initialPoint ?? center}
          onClose={() => setModalOpen(false)}
        />
      )}

      {/* Kommentar-modal */}
      {commentsOpen && selectedPlace && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-neutral-900">
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-neutral-800">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
                Kommentarer – {selectedPlace.navn}
              </h2>
              <button
                type="button"
                onClick={() => setCommentsOpen(false)}
                className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <span className="sr-only">Lukk</span>✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4">
              <Comments occurrenceId={`place_${selectedPlace.id}`} />
            </div>
          </div>
        </div>
      )}

      {/* Edit-modal for stedsnavn */}
      {editOpen && selectedPlace && (
        <EditPlaceModal
          place={selectedPlace}
          onClose={() => setEditOpen(false)}
        />
      )}

      {/* Delete-modal for stedsnavn */}
      {deleteOpen && selectedPlace && (
        <DeletePlaceModal
          place={selectedPlace}
          onCancel={() => setDeleteOpen(false)}
          onDeleted={() => {
            setDeleteOpen(false);
            setSelectedPlace(null);
            setCommentsOpen(false);
          }}
        />
      )}
    </div>
  );
}

/**
 * Modal for å opprette et nytt sted
 */
type NewPlaceModalProps = {
  initialPoint: LatLng;
  onClose: () => void;
};

import type { MapMouseEvent } from "@vis.gl/react-google-maps";
import Link from "next/link";

function NewPlaceModal({ initialPoint, onClose }: NewPlaceModalProps) {
  const [navn, setNavn] = useState("");
  const [beskrivelse, setBeskrivelse] = useState("");
  const [point, setPoint] = useState<LatLng>(initialPoint);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeil(null);

    if (!navn.trim()) {
      setFeil("Navn må fylles ut.");
      return;
    }
    if (!beskrivelse.trim()) {
      setFeil("Beskrivelse må fylles ut.");
      return;
    }

    try {
      setIsSubmitting(true);
      await createLocalPlace({
        navn: navn.trim(),
        beskrivelse: beskrivelse.trim(),
        lat: point.lat,
        lng: point.lng,
      });
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Kunne ikke lagre stedsnavnet. Prøv igjen.";
      setFeil(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMapClick = (ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (!latLng) return;

    setPoint({
      lat: latLng.lat,
      lng: latLng.lng,
    });
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 px-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-neutral-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-neutral-800">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
            Nytt stedsnavn
          </h2>
          <button
            type="button"
            onClick={() => !isSubmitting && onClose()}
            className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800"
          >
            <span className="sr-only">Lukk</span>✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4">
          {feil && (
            <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
              {feil}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Navn */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Navn på stedet
              </label>
              <input
                type="text"
                value={navn}
                onChange={(e) => setNavn(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
                placeholder="Litjvasskjølen?"
              />
            </div>

            {/* Beskrivelse */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Beskrivelse
              </label>
              <textarea
                value={beskrivelse}
                onChange={(e) => setBeskrivelse(e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
                placeholder="Hvordan kom dette navnet til, eller hva betyr det?"
              />
            </div>

            {/* Lite kart for plassering */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Plassering
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Klikk i kartet for å plassere markøren der stedet ligger.
              </p>

              <div className="mt-1 h-64 overflow-hidden rounded-xl border border-neutral-300 dark:border-neutral-700">
                <Map
                  style={{ width: "100%", height: "100%" }}
                  defaultCenter={point}
                  defaultZoom={16}
                  mapTypeId={"satellite" as google.maps.MapTypeId}
                  disableDefaultUI
                  zoomControl
                  onClick={handleMapClick}
                >
                  <Marker position={point} />
                </Map>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => !isSubmitting && onClose()}
                disabled={isSubmitting}
                className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
              >
                Avbryt
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-blue-900 px-5 py-2 text-sm font-medium text-white shadow-md transition-colors hover:bg-blue-800 disabled:opacity-60"
              >
                {isSubmitting ? "Lagrer…" : "Lagre stedsnavn"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal for å redigere et eksisterende stedsnavn
 */
type EditPlaceModalProps = {
  place: LocalPlace;
  onClose: () => void;
};

function EditPlaceModal({ place, onClose }: EditPlaceModalProps) {
  const [navn, setNavn] = useState(place.navn);
  const [beskrivelse, setBeskrivelse] = useState(place.beskrivelse);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeil(null);

    if (!navn.trim()) {
      setFeil("Navn må fylles ut.");
      return;
    }
    if (!beskrivelse.trim()) {
      setFeil("Beskrivelse må fylles ut.");
      return;
    }

    try {
      setIsSubmitting(true);
      await updateLocalPlace({
        id: place.id,
        navn: navn.trim(),
        beskrivelse: beskrivelse.trim(),
        lat: place.lat,
        lng: place.lng,
      });

      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Kunne ikke oppdatere stedsnavnet. Prøv igjen.";
      setFeil(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 px-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-neutral-900">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-neutral-800">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
            Rediger stedsnavn
          </h2>
          <button
            type="button"
            onClick={() => !isSubmitting && onClose()}
            className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800"
          >
            <span className="sr-only">Lukk</span>✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4">
          {feil && (
            <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
              {feil}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Navn på stedet
              </label>
              <input
                type="text"
                value={navn}
                onChange={(e) => setNavn(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                Beskrivelse
              </label>
              <textarea
                value={beskrivelse}
                onChange={(e) => setBeskrivelse(e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
              />
            </div>

            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Plasseringen på kartet forblir den samme.
            </p>

            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => !isSubmitting && onClose()}
                disabled={isSubmitting}
                className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
              >
                Avbryt
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-blue-900 px-5 py-2 text-sm font-medium text-white shadow-md transition-colors hover:bg-blue-800 disabled:opacity-60"
              >
                {isSubmitting ? "Lagrer…" : "Lagre endringer"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal for å bekrefte sletting
 */
type DeletePlaceModalProps = {
  place: LocalPlace;
  onCancel: () => void;
  onDeleted: () => void;
};

function DeletePlaceModal({
  place,
  onCancel,
  onDeleted,
}: DeletePlaceModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);

  const handleConfirm = async () => {
    setFeil(null);
    try {
      setIsSubmitting(true);
      await deleteLocalPlace(place.id);
      onDeleted();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Kunne ikke slette stedsnavnet. Prøv igjen.";
      setFeil(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-neutral-900">
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
          Slett stedsnavn
        </h2>
        <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-200">
          Er du sikker på at du vil slette{" "}
          <span className="font-semibold">{place.navn}</span>? Denne handlingen
          kan ikke angres.
        </p>

        {feil && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">{feil}</p>
        )}

        <div className="mt-4 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => !isSubmitting && onCancel()}
            disabled={isSubmitting}
            className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            Avbryt
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="rounded-xl bg-red-600 px-5 py-2 text-sm font-medium text-white shadow-md transition-colors hover:bg-red-700 disabled:opacity-60"
          >
            {isSubmitting ? "Sletter…" : "Slett"}
          </button>
        </div>
      </div>
    </div>
  );
}
