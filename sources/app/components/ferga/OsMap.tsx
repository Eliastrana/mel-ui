import { Palette } from "@/constants/theme";
import { FAST_BOAT_MMSI } from "@/components/ferga/VesselDetails";
import { selectionFeedback } from "@/lib/feedback";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Platform,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from "react-native";
import { useForegroundPermissions } from "expo-location";
import { router } from "expo-router";
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from "react-native-maps";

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
    variant?: "page" | "card";
    /** Optional style override for the outer container */
    style?: StyleProp<ViewStyle>;
};

const REFRESH_MS = 30_000;
const ANDROID_MARKERS = {
    ferry: require("@/assets/images/map/ferry.png"),
    fastBoat: require("@/assets/images/map/fast-boat.png"),
};

const mapStyles = [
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
        stylers: [{ color: "#abce83" }],
    },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#aee2e0" }] },
];

const API_BASE_URL = "https://www.meloya.no";

export default function OsMap({ variant = "page", style }: OsMapProps) {
    const [locationPermission] = useForegroundPermissions();
    const [vessels, setVessels] = useState<Vessel[]>([]);
    const [error, setError] = useState<string | null>(null);
    const mapRef = useRef<MapView | null>(null);
    const fitted = useRef(false);
    const [mapReady, setMapReady] = useState(false);
    const [mapHeight, setMapHeight] = useState(0);

    const containerStyle = variant === "page" ? styles.fill : styles.cardHeight;

    const fetchPositions = useCallback(async () => {
        try {
            setError(null);
            // Same endpoint as the website's map: ferry plus hurtigbåt.
            const res = await fetch(`${API_BASE_URL}/api/os-positions`, { headers: { "Cache-Control": "no-cache" } });
            if (!res.ok) throw new Error(`Status ${res.status}`);
            const data = (await res.json()) as { vessels?: Vessel[] };
            setVessels(Array.isArray(data.vessels) ? data.vessels : []);
        } catch (e) {
            console.log("[Ferry] fetchPositions error:", e);
            setError("Kunne ikke hente fergeposisjoner");
        }
    }, []);

    useEffect(() => {
        fetchPositions();
        const id = setInterval(fetchPositions, REFRESH_MS);
        return () => clearInterval(id);
    }, [fetchPositions]);

    // Frame every boat once when the first positions arrive; later refreshes just move the markers.
    useEffect(() => {
        if (fitted.current || !mapReady || !mapHeight || vessels.length === 0) return;
        fitted.current = true;
        const coords = vessels.map((v) => ({ latitude: v.lat, longitude: v.lon }));
        const padding = variant === "page" ? { top: 76, right: 36, bottom: Math.round(mapHeight * 0.48), left: 36 } : { top: 24, right: 24, bottom: 24, left: 24 };
        // Leave room for the full bitmap, including where the ferry sheet covers the map.
        const edgePadding = Platform.OS === "android" && variant === "page"
            ? { top: 105, right: 48, bottom: Math.round(mapHeight * 0.45) + 42, left: 48 }
            : padding;
        mapRef.current?.fitToCoordinates(coords, { edgePadding, animated: false });
    }, [mapHeight, mapReady, variant, vessels]);

    const initialRegion = useMemo<Region | undefined>(() => {
        const first = vessels[0];
        return first ? { latitude: first.lat, longitude: first.lon, latitudeDelta: 0.1, longitudeDelta: 0.1 } : undefined;
    }, [vessels.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

    if (error && vessels.length === 0) {
        return (
            <View style={[styles.stateBox, containerStyle, style, styles.stateError]}>
                <Text style={styles.stateErrorText}>{error}</Text>
            </View>
        );
    }

    if (!initialRegion) {
        return (
            <View style={[styles.stateBox, containerStyle, style]}>
                <ActivityIndicator />
                <Text style={styles.stateText}>Laster ferjer...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.mapWrap, variant === "card" && styles.clip, containerStyle, style]}>
            <MapView
                ref={(r) => {
                    mapRef.current = r;
                }}
                // iOS uses Apple Maps (default provider); Android keeps Google Maps.
                provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
                style={styles.nativeMap}
                onMapReady={() => setMapReady(true)}
                onLayout={(event) => setMapHeight(event.nativeEvent.layout.height)}
                initialRegion={initialRegion}
                customMapStyle={Platform.OS === "android" ? (mapStyles as any) : undefined}
                mapType="standard"
                showsPointsOfInterest={false}
                showsCompass={false}
                showsUserLocation={Platform.OS === "ios" || locationPermission?.granted === true}
                toolbarEnabled={false}
            >
                {vessels.map((v) => {
                    const isFerry = v.mmsi !== FAST_BOAT_MMSI;
                    return (
                        <Marker
                            key={v.mmsi}
                            coordinate={{ latitude: v.lat, longitude: v.lon }}
                            anchor={{ x: 0.5, y: 0.5 }}
                            image={Platform.OS === "android" ? (isFerry ? ANDROID_MARKERS.ferry : ANDROID_MARKERS.fastBoat) : undefined}
                            tracksViewChanges={false}
                            onPress={() => { selectionFeedback(); router.push({ pathname: "/vessel/[mmsi]", params: { mmsi: String(v.mmsi), name: v.name, sog: String(v.sog ?? ""), cog: String(v.cog ?? ""), msgtime: v.msgtime ?? "" } }); }}
                        >
                            {Platform.OS !== "android" && (
                                <Image
                                    source={isFerry ? require("../../assets/meloytind.png") : require("../../assets/skarstind.png")}
                                    style={isFerry ? { width: 72, height: 58 } : { width: 58, height: 47 }}
                                    resizeMode="contain"
                                />
                            )}
                        </Marker>
                    );
                })}
            </MapView>

        </View>
    );
}

const styles = StyleSheet.create({
    // ✅ Fill parent (use this for fullscreen screens)
    fill: { flex: 1 },

    // ✅ Card variant keeps height
    cardHeight: { height: 220 },

    // ✅ For fullscreen behind a sheet, usually you want square corners
    // If you want rounded corners in card usage, pass style={{ borderRadius: 16 }} when variant="card"
    mapWrap: {
        width: "100%",
        borderRadius: 0,
        backgroundColor: Palette.inset,
    },

    clip: { overflow: "hidden" },
    nativeMap: { width: "100%", height: "100%" },

    stateBox: {
        width: "100%",
        borderRadius: 0,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: Palette.ink,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0b1220",
        gap: 10,
        padding: 16,
    },
    stateText: { color: "#cbd5e1" },

    stateError: { borderColor: "rgba(239,68,68,0.4)" },
    stateErrorText: { color: "#fca5a5", textAlign: "center" },
});
