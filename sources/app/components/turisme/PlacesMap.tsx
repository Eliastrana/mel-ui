import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Image } from "expo-image";
import MapView, { type Region } from "react-native-maps";
import { Palette } from "@/constants/theme";
import { openPlace } from "@/components/turisme/PlaceRow";
import type { PlaceCardData } from "@/lib/queries/lokasjoner";

type Located = PlaceCardData & { latitude: number; longitude: number };
type Screen = { x: number; y: number; members: Located[] };

/** Photo pins this close (in points) would overlap, so they merge into a count. */
const MERGE_X = 50;
const MERGE_Y = 54;
const PIN = { width: 48, height: 56 };
const BADGE = 40;

/** Web-mercator y, which is how the map draws latitude. */
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

function project(p: { latitude: number; longitude: number }, region: Region, w: number, h: number) {
    const yTop = mercY(region.latitude + region.latitudeDelta / 2);
    const yBottom = mercY(region.latitude - region.latitudeDelta / 2);
    return {
        x: ((p.longitude - (region.longitude - region.longitudeDelta / 2)) / region.longitudeDelta) * w,
        y: ((yTop - mercY(p.latitude)) / (yTop - yBottom)) * h,
    };
}

function cluster(places: Located[], region: Region, w: number, h: number): Screen[] {
    let out: Screen[] = places.map((p) => ({ ...project(p, region, w, h), members: [p] }));
    // Merging moves a group's centre, so repeat until no two groups are close enough to overlap.
    for (let merged = true; merged; ) {
        merged = false;
        outer: for (let i = 0; i < out.length; i++) {
            for (let j = i + 1; j < out.length; j++) {
                if (Math.abs(out[i].x - out[j].x) < MERGE_X && Math.abs(out[i].y - out[j].y) < MERGE_Y) {
                    const members = [...out[i].members, ...out[j].members];
                    const at = members.map((m) => project(m, region, w, h));
                    out = out.filter((_, k) => k !== i && k !== j);
                    out.push({ x: at.reduce((s, a) => s + a.x, 0) / at.length, y: at.reduce((s, a) => s + a.y, 0) / at.length, members });
                    merged = true;
                    break outer;
                }
            }
        }
    }
    return out;
}

function fitRegion(points: { latitude: number; longitude: number }[], pad = 1.4, min = { lat: 0.04, lon: 0.06 }): Region {
    const lats = points.map((p) => p.latitude);
    const lons = points.map((p) => p.longitude);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLon = Math.min(...lons), maxLon = Math.max(...lons);
    const latitudeDelta = Math.max((maxLat - minLat) * pad, min.lat);
    return {
        // Pins are drawn upwards from their position, so the view sits a little north of the points to keep them whole.
        latitude: (minLat + maxLat) / 2 + latitudeDelta * 0.12,
        longitude: (minLon + maxLon) / 2,
        latitudeDelta,
        longitudeDelta: Math.max((maxLon - minLon) * pad, min.lon),
    };
}

/** The place's photo, fetched tiny (72 px) since it is drawn at 40 pt. */
function PhotoPin({ place, x, y }: { place: Located; x: number; y: number }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={place.title}
            onPress={() => openPlace(place)}
            hitSlop={4}
            style={[styles.pin, { left: x - PIN.width / 2, top: y - PIN.height }]}
        >
            <View style={styles.pinBubble}>
                {place.imageUrl ? (
                    <Image source={{ uri: `${place.imageUrl}?w=72&h=72&fit=crop&auto=format&q=50` }} style={styles.pinImage} contentFit="cover" cachePolicy="memory-disk" />
                ) : (
                    <View style={[styles.pinImage, { backgroundColor: Palette.accentSoft }]} />
                )}
            </View>
            <View style={styles.pinTip} />
        </Pressable>
    );
}

/**
 * Apple Maps with a photo pin per place. Pins that sit too close merge into a count; tap one to zoom in, tap a photo
 * pin to open the place.
 *
 * The pins are ordinary views laid over the map and placed from its visible region, not native map markers: adding or
 * moving markers crashes the native map under the new architecture (`AIRMap insertReactSubview`).
 */
export default function PlacesMap({ places, visibleIds, height = 390 }: { places: PlaceCardData[]; visibleIds: Set<string>; height?: number }) {
    const map = useRef<MapView>(null);
    const [size, setSize] = useState<{ w: number; h: number } | null>(null);
    const located = useMemo(() => places.filter((p): p is Located => typeof p.latitude === "number" && typeof p.longitude === "number" && visibleIds.has(p._id)), [places, visibleIds]);

    const initial = useMemo(() => (located.length ? fitRegion(located, 1.08, { lat: 0.02, lon: 0.03 }) : { latitude: 66.83, longitude: 13.45, latitudeDelta: 0.12, longitudeDelta: 0.2 }), [located]);
    const [region, setRegion] = useState<Region>(initial);

    // A new filter refits the map to what is left.
    const fitKey = located.map((p) => p._id).join(",");
    const firstFit = useRef(true);
    useEffect(() => {
        if (firstFit.current) { firstFit.current = false; return; }
        if (located.length) map.current?.animateToRegion(initial, 350);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fitKey]);

    const readRegion = () => {
        void map.current?.getMapBoundaries().then(({ northEast: ne, southWest: sw }) =>
            setRegion({ latitude: (ne.latitude + sw.latitude) / 2, longitude: (ne.longitude + sw.longitude) / 2, latitudeDelta: Math.abs(ne.latitude - sw.latitude), longitudeDelta: Math.abs(ne.longitude - sw.longitude) }),
        ).catch(() => {});
    };

    const groups = useMemo(() => (size ? cluster(located, region, size.w, size.h) : []), [located, region, size]);

    const zoomInto = (g: Screen) => map.current?.animateToRegion(fitRegion(g.members, 2.6, { lat: 0.012, lon: 0.018 }), 350);
    const onLayout = (e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

    return (
        <View style={[styles.wrap, { height }]} onLayout={onLayout}>
            <MapView
                ref={map}
                style={StyleSheet.absoluteFill}
                initialRegion={initial}
                showsPointsOfInterest={false}
                rotateEnabled={false}
                onMapReady={readRegion}
                onRegionChange={setRegion}
                onRegionChangeComplete={setRegion}
                accessibilityLabel="Kart over steder på Meløya"
            />
            <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
                {groups.map((g) =>
                    g.members.length === 1 ? (
                        <PhotoPin key={g.members[0]._id} place={g.members[0]} x={g.x} y={g.y} />
                    ) : (
                        <Pressable
                            key={g.members.map((m) => m._id).join("+")}
                            accessibilityRole="button"
                            accessibilityLabel={`${g.members.length} steder, trykk for å zoome inn`}
                            onPress={() => zoomInto(g)}
                            hitSlop={4}
                            style={[styles.cluster, { left: g.x - BADGE / 2, top: g.y - BADGE / 2 }]}
                        >
                            <Text style={styles.clusterText}>{g.members.length}</Text>
                        </Pressable>
                    ),
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { borderRadius: 22, borderCurve: "continuous", overflow: "hidden", backgroundColor: Palette.inset },
    pin: { position: "absolute", width: PIN.width, height: PIN.height, alignItems: "center" },
    pinBubble: { width: 46, height: 46, borderRadius: 23, padding: 3, backgroundColor: "#fff", shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
    pinImage: { width: 40, height: 40, borderRadius: 20 },
    pinTip: { width: 0, height: 0, marginTop: -1, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: "transparent", borderRightColor: "transparent", borderTopColor: "#fff" },
    cluster: { position: "absolute", minWidth: BADGE, height: BADGE, paddingHorizontal: 6, borderRadius: BADGE / 2, backgroundColor: Palette.accent, borderWidth: 3, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
    clusterText: { fontSize: 15, fontWeight: "800", color: Palette.onAccent },
});
