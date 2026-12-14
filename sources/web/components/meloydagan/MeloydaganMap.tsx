"use client";

import { useEffect, useMemo, type CSSProperties } from "react";
import {
  APIProvider,
  Map,
  Marker,
  useMap,
} from "@vis.gl/react-google-maps";
import type { MeloydaganLocation, MeloydaganMapArea } from "@/lib/meloydagan";
import { getMeloydaganLocationIconMarkup } from "@/lib/meloydagan";

const DEFAULT_CENTER = {
  lat: 66.82816336180439,
  lng: 13.404213369213743,
};

const MAP_STYLE: CSSProperties = {
  width: "100%",
  height: "100%",
};

const MELØYDAGAN_MAP_STYLES: google.maps.MapTypeStyle[] = [
  {
    elementType: "geometry",
    stylers: [{ color: "#ebe3cd" }],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#523735" }],
  },
  {
    elementType: "labels.text.stroke",
    stylers: [{ color: "#f5f1e6" }],
  },

  {
    featureType: "administrative",
    elementType: "geometry.stroke",
    stylers: [{ color: "#c9b2a6" }],
  },
  {
    featureType: "administrative.land_parcel",
    elementType: "geometry.stroke",
    stylers: [{ color: "#dcd2be" }],
  },
  {
    featureType: "administrative.land_parcel",
    elementType: "labels.text.fill",
    stylers: [{ color: "#ae9e90" }],
  },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#6b4f46" }],
  },
  {
    featureType: "administrative.neighborhood",
    elementType: "labels.text.fill",
    stylers: [{ color: "#7d645c" }],
  },

  {
    featureType: "landscape.natural",
    elementType: "geometry",
    stylers: [{ color: "#dfd2ae" }],
  },
  {
    featureType: "landscape.natural.terrain",
    elementType: "geometry",
    stylers: [{ color: "#d6c7a1" }],
  },
  {
    featureType: "landscape.natural",
    elementType: "labels.text.fill",
    stylers: [{ color: "#7d7063" }],
  },

  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#dfd2ae" }],
  },
  {
    featureType: "poi",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi.business",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry.fill",
    stylers: [{ color: "#a5b076" }],
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{ color: "#447530" }],
  },

  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#f5f1e6" }],
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#d6c0a4" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#806b63" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#f8c967" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#e9bc62" }],
  },
  {
    featureType: "road.highway.controlled_access",
    elementType: "geometry",
    stylers: [{ color: "#e98d58" }],
  },
  {
    featureType: "road.highway.controlled_access",
    elementType: "geometry.stroke",
    stylers: [{ color: "#db8555" }],
  },

  {
    featureType: "transit",
    elementType: "geometry",
    stylers: [{ color: "#dfd2ae" }],
  },
  {
    featureType: "transit.station",
    stylers: [{ visibility: "off" }],
  },

  {
    featureType: "water",
    elementType: "geometry.fill",
    stylers: [{ color: "#b9d3c2" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#92998d" }],
  },
];

const CUSTOM_ICON_MAX_SIDE = 70;
const DEFAULT_MARKER_WIDTH = 35;
const DEFAULT_MARKER_HEIGHT = 54;
const DEFAULT_MARKER_ANCHOR_X = 21;
const DEFAULT_MARKER_ANCHOR_Y = 51;
const ROUTE_START_ZOOM = 15.8;
const ROUTE_END_ZOOM = 15.2;
const ROUTE_START_HOLD_MS = 2350;
const ROUTE_ZOOM_OUT_MS = 950;
const ROUTE_OVERVIEW_HOLD_MS = 650;
const ROUTE_ZOOM_IN_MS = 950;
const ROUTE_OVERVIEW_PADDING = 20;
const ROUTE_OVERVIEW_MAX_ZOOM = 12.5;
const ROUTE_ANIMATION_STORAGE_PREFIX = "stillefjerding-route-animation-seen:";
const routePathCache = new globalThis.Map<string, google.maps.LatLngLiteral[]>();

function buildRouteCacheKey(location: MeloydaganLocation) {
  return location.routePolyline ?? location.id;
}

function buildRouteAnimationStorageKey(routeCacheKey: string) {
  return `${ROUTE_ANIMATION_STORAGE_PREFIX}${routeCacheKey}`;
}

function decodeEncodedPolyline(encodedPath: string): google.maps.LatLngLiteral[] {
  const coordinates: google.maps.LatLngLiteral[] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  while (index < encodedPath.length) {
    let result = 0;
    let shift = 0;
    let byte = 0;

    do {
      byte = encodedPath.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    latitude += (result & 1) !== 0 ? ~(result >> 1) : result >> 1;

    result = 0;
    shift = 0;

    do {
      byte = encodedPath.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    longitude += (result & 1) !== 0 ? ~(result >> 1) : result >> 1;

    coordinates.push({
      lat: latitude / 1e5,
      lng: longitude / 1e5,
    });
  }

  return coordinates;
}

function easeInOutCubic(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function interpolatePoint(
  from: google.maps.LatLngLiteral,
  to: google.maps.LatLngLiteral,
  progress: number,
): google.maps.LatLngLiteral {
  return {
    lat: from.lat + (to.lat - from.lat) * progress,
    lng: from.lng + (to.lng - from.lng) * progress,
  };
}

function setMapCamera(
  map: google.maps.Map,
  center: google.maps.LatLngLiteral,
  zoom: number,
) {
  if (typeof map.moveCamera === "function") {
    map.moveCamera({ center, zoom });
    return;
  }

  map.setCenter(center);
  map.setZoom(zoom);
}

function scaleIconToMaxSide(
  width: number,
  height: number,
  maxSide: number,
): { width: number; height: number } {
  const largestSide = Math.max(width, height);
  if (largestSide <= 0) {
    return { width: maxSide, height: maxSide };
  }

  const scale = maxSide / largestSide;
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

function buildMarkerGeometry(
  width: number,
  height: number,
  anchorX: number,
  anchorY: number,
) {
  if (typeof google === "undefined" || !google.maps) {
    return {};
  }

  const PointCtor = google.maps.Point;
  const SizeCtor = google.maps.Size;

  if (typeof PointCtor !== "function" || typeof SizeCtor !== "function") {
    return {};
  }

  return {
    anchor: new PointCtor(anchorX, anchorY),
    scaledSize: new SizeCtor(width, height),
  };
}

function buildMarkerIcon(location: MeloydaganLocation) {
  if (location.iconImageUrl) {
    const scaledDimensions =
      typeof location.iconImageWidth === "number" &&
      location.iconImageWidth > 0 &&
      typeof location.iconImageHeight === "number" &&
      location.iconImageHeight > 0
        ? scaleIconToMaxSide(
            location.iconImageWidth,
            location.iconImageHeight,
            CUSTOM_ICON_MAX_SIDE,
          )
        : { width: CUSTOM_ICON_MAX_SIDE, height: CUSTOM_ICON_MAX_SIDE };

    return {
      url: location.iconImageUrl,
      ...buildMarkerGeometry(
        scaledDimensions.width,
        scaledDimensions.height,
        scaledDimensions.width / 2,
        scaledDimensions.height / 2,
      ),
    };
  }

  const iconMarkup = getMeloydaganLocationIconMarkup(
    location.iconKey,
    location.iconColor,
  );

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${DEFAULT_MARKER_WIDTH}" height="${DEFAULT_MARKER_HEIGHT}" viewBox="0 0 56 72">
      <defs>
        <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="rgba(15,23,42,0.35)" />
        </filter>
      </defs>
      <g filter="url(#shadow)">
        <path d="M28 3C15.297 3 5 13.297 5 26c0 18.019 23 40 23 40s23-21.981 23-40C51 13.297 40.703 3 28 3Z" fill="${location.iconColor}" />
        <circle cx="28" cy="26" r="15" fill="white" fill-opacity="0.96" />
        <g transform="translate(12 10)">
          ${iconMarkup}
        </g>
      </g>
    </svg>
  `;

  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    ...buildMarkerGeometry(
      DEFAULT_MARKER_WIDTH,
      DEFAULT_MARKER_HEIGHT,
      DEFAULT_MARKER_ANCHOR_X,
      DEFAULT_MARKER_ANCHOR_Y,
    ),
  };
}

function FitToFestivalArea({
  locations,
  mapArea,
  selectedLocationId,
}: {
  locations: MeloydaganLocation[];
  mapArea: MeloydaganMapArea | null;
  selectedLocationId?: string;
}) {
  const map = useMap("stillefjerding-map");

  useEffect(() => {
    if (!map || selectedLocationId) return;

    if (mapArea && mapArea.points.length >= 3) {
      const bounds = new google.maps.LatLngBounds();
      mapArea.points.forEach((point) => {
        bounds.extend(point);
      });

      map.fitBounds(bounds, 40);
      return;
    }

    if (locations.length === 0) return;

    if (locations.length === 1) {
      map.setCenter({ lat: locations[0].lat, lng: locations[0].lng });
      map.setZoom(15);
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    locations.forEach((location) => {
      bounds.extend({ lat: location.lat, lng: location.lng });
    });

    map.fitBounds(bounds, 80);
  }, [locations, map, mapArea, selectedLocationId]);

  return null;
}

function MapAreaOverlay({ mapArea }: { mapArea: MeloydaganMapArea | null }) {
  const map = useMap("stillefjerding-map");

  useEffect(() => {
    if (!map || !mapArea || mapArea.points.length < 3) {
      return undefined;
    }

    const polygon = new google.maps.Polygon({
      map,
      paths: mapArea.points,
      strokeColor: mapArea.fillColor,
      strokeOpacity: 0.7,
      strokeWeight: 2,
      fillColor: mapArea.fillColor,
      fillOpacity: 0.18,
      clickable: false,
      zIndex: 2,
    });

    return () => {
      polygon.setMap(null);
    };
  }, [map, mapArea]);

  return null;
}

function RouteOverlay({
  location,
  pinToEndWhenStatic,
}: {
  location: MeloydaganLocation | null;
  pinToEndWhenStatic: boolean;
}) {
  const map = useMap("stillefjerding-map");

  useEffect(() => {
    let didCancel = false;
    let animationFrameId: number | null = null;
    let routePolylines: google.maps.Polyline[] = [];

    if (
      !map ||
      !location ||
      typeof location.routePolyline !== "string" ||
      location.routePolyline.length === 0
    ) {
      return undefined;
    }

    const routePolyline = location.routePolyline;
    const routeCacheKey = buildRouteCacheKey(location);
    const animationStorageKey = buildRouteAnimationStorageKey(routeCacheKey);

    void (async () => {
      try {
        let routePath = routePathCache.get(routeCacheKey) ?? null;

        if (!routePath) {
          routePath = decodeEncodedPolyline(routePolyline);
          routePathCache.set(routeCacheKey, routePath);
        }

        if (routePath.length < 2) return;

        let shouldAnimate = true;

        try {
          shouldAnimate =
            window.localStorage.getItem(animationStorageKey) !== "seen";
        } catch (error: unknown) {
          console.warn("Kunne ikke lese animasjonsstatus for Meløydagan-rute:", error);
        }

        const startPoint = routePath[0];
        const endPoint = routePath[routePath.length - 1];

        const corePolyline = new google.maps.Polyline({
          map,
          path: shouldAnimate ? [startPoint] : routePath,
          geodesic: true,
          strokeColor: "#d97706",
          strokeOpacity: 0.98,
          strokeWeight: 4,
          zIndex: 40,
        });

        routePolylines = [corePolyline];

        if (!shouldAnimate) {
          if (pinToEndWhenStatic) {
            setMapCamera(map, endPoint, ROUTE_END_ZOOM);
          }
          return;
        }

        const bounds = new google.maps.LatLngBounds();
        routePath.forEach((point) => bounds.extend(point));

        map.fitBounds(bounds, ROUTE_OVERVIEW_PADDING);

        const overviewCenterLatLng = map.getCenter();
        const overviewCenter = overviewCenterLatLng
          ? {
              lat: overviewCenterLatLng.lat(),
              lng: overviewCenterLatLng.lng(),
            }
          : startPoint;
        const overviewZoom = Math.min(
          map.getZoom() ?? ROUTE_OVERVIEW_MAX_ZOOM,
          ROUTE_OVERVIEW_MAX_ZOOM,
        );

        setMapCamera(map, startPoint, ROUTE_START_ZOOM);

        const drawDurationMs = Math.min(
          Math.max(routePath.length * 18, 1400),
          3000,
        );
        const totalDurationMs =
          ROUTE_START_HOLD_MS +
          ROUTE_ZOOM_OUT_MS +
          ROUTE_OVERVIEW_HOLD_MS +
          drawDurationMs +
          ROUTE_ZOOM_IN_MS;

        const animate = (startTime: number) => {
          const step = (now: number) => {
            if (didCancel) return;

            const elapsedMs = now - startTime;
            const zoomOutStartMs = ROUTE_START_HOLD_MS;
            const drawStartMs = zoomOutStartMs + ROUTE_ZOOM_OUT_MS;
            const overviewHoldEndMs = drawStartMs + ROUTE_OVERVIEW_HOLD_MS;
            const zoomInStartMs = overviewHoldEndMs + drawDurationMs;

            if (elapsedMs < zoomOutStartMs) {
              routePolylines.forEach((polyline) => {
                polyline.setPath([startPoint]);
              });
              setMapCamera(map, startPoint, ROUTE_START_ZOOM);
            } else if (elapsedMs < drawStartMs) {
              const progress = easeInOutCubic(
                (elapsedMs - zoomOutStartMs) / ROUTE_ZOOM_OUT_MS,
              );

              routePolylines.forEach((polyline) => {
                polyline.setPath([startPoint]);
              });
              setMapCamera(
                map,
                interpolatePoint(startPoint, overviewCenter, progress),
                ROUTE_START_ZOOM + (overviewZoom - ROUTE_START_ZOOM) * progress,
              );
            } else if (elapsedMs < overviewHoldEndMs) {
              routePolylines.forEach((polyline) => {
                polyline.setPath([startPoint]);
              });
              setMapCamera(map, overviewCenter, overviewZoom);
            } else if (elapsedMs < zoomInStartMs) {
              const progress = Math.min(
                (elapsedMs - overviewHoldEndMs) / drawDurationMs,
                1,
              );
              const scaledProgress = progress * (routePath.length - 1);
              const wholePointCount = Math.floor(scaledProgress) + 1;
              const nextPointIndex = Math.min(
                wholePointCount,
                routePath.length - 1,
              );
              const segmentProgress = scaledProgress - Math.floor(scaledProgress);
              const visiblePath = routePath.slice(0, wholePointCount);

              if (nextPointIndex > wholePointCount - 1) {
                visiblePath.push(
                  interpolatePoint(
                    routePath[wholePointCount - 1],
                    routePath[nextPointIndex],
                    segmentProgress,
                  ),
                );
              }

              routePolylines.forEach((polyline) => {
                polyline.setPath(visiblePath);
              });
              setMapCamera(map, overviewCenter, overviewZoom);
            } else {
              const progress = easeInOutCubic(
                Math.min((elapsedMs - zoomInStartMs) / ROUTE_ZOOM_IN_MS, 1),
              );

              routePolylines.forEach((polyline) => {
                polyline.setPath(routePath);
              });
              setMapCamera(
                map,
                interpolatePoint(overviewCenter, endPoint, progress),
                overviewZoom + (ROUTE_END_ZOOM - overviewZoom) * progress,
              );

              if (progress >= 1) {
                try {
                  window.localStorage.setItem(animationStorageKey, "seen");
                } catch (error: unknown) {
                  console.warn(
                    "Kunne ikke lagre animasjonsstatus for Meløydagan-rute:",
                    error,
                  );
                }
              }
            }

            if (elapsedMs < totalDurationMs) {
              animationFrameId = window.requestAnimationFrame(step);
            }
          };

          animationFrameId = window.requestAnimationFrame(step);
        };

        animate(performance.now());
      } catch (error: unknown) {
        console.error("Kunne ikke beregne kjørerute:", error);
      }
    })();

    return () => {
      didCancel = true;
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }
      routePolylines.forEach((polyline) => polyline.setMap(null));
    };
  }, [location, map, pinToEndWhenStatic]);

  return null;
}

function MeloydaganMapInner({
  locations,
  mapArea,
  selectedLocationId,
  onSelect,
}: {
  locations: MeloydaganLocation[];
  mapArea: MeloydaganMapArea | null;
  selectedLocationId?: string;
  onSelect?: (locationId: string) => void;
}) {
  const explicitSelectedLocation = useMemo(() => {
    return locations.find((location) => location.id === selectedLocationId) ?? null;
  }, [locations, selectedLocationId]);

  const routeLocation = useMemo(() => {
    if (explicitSelectedLocation) {
      return explicitSelectedLocation;
    }

    return (
      locations.find(
        (location) =>
          typeof location.routePolyline === "string" &&
          location.routePolyline.length > 0,
      ) ?? null
    );
  }, [explicitSelectedLocation, locations]);

  return (
    <Map
      id="stillefjerding-map"
      style={MAP_STYLE}
      defaultCenter={DEFAULT_CENTER}
      defaultZoom={13}
      mapTypeId={"roadmap" as google.maps.MapTypeId}
      disableDefaultUI={true}
      zoomControl={true}
      streetViewControl={false}
      fullscreenControl={false}
      mapTypeControl={false}
      clickableIcons={false}
      styles={MELØYDAGAN_MAP_STYLES}
    >
      <MapAreaOverlay mapArea={mapArea} />
      <FitToFestivalArea
        locations={locations}
        mapArea={mapArea}
        selectedLocationId={selectedLocationId}
      />
      <RouteOverlay
        location={routeLocation}
        pinToEndWhenStatic={Boolean(explicitSelectedLocation)}
      />

      {locations.map((location) => (
        <Marker
          key={location.id}
          position={{ lat: location.lat, lng: location.lng }}
          onClick={() => onSelect?.(location.id)}
          zIndex={location.id === explicitSelectedLocation?.id ? 100 : 10}
          icon={buildMarkerIcon(location)}
        />
      ))}
    </Map>
  );
}

export default function MeloydaganMap({
  locations,
  mapArea,
  selectedLocationId,
  onSelect,
}: {
  locations: MeloydaganLocation[];
  mapArea: MeloydaganMapArea | null;
  selectedLocationId?: string;
  onSelect?: (locationId: string) => void;
}) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

  if (!apiKey) {
    return (
      <div className="flex h-full items-center justify-center border border-dashed border-neutral-300 bg-white/70 px-6 text-center text-sm text-neutral-600 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-300">
        Kartet trenger <code className="mx-1">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code>{" "}
        for å vises.
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} libraries={["routes"]}>
      <MeloydaganMapInner
        locations={locations}
        mapArea={mapArea}
        selectedLocationId={selectedLocationId}
        onSelect={onSelect}
      />
    </APIProvider>
  );
}
