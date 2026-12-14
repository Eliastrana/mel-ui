import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

export type CompassPlace = { id: string; bearing: number; index: number; target: boolean; visited: boolean };

const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const DOT = 30;

/**
 * Sprer prikker som ligger så tett at de ville overlappet: de skyves litt fra hverandre langs ringen og står side
 * om side. Beregnes på nytt hver gang, så de glir sammen igjen av seg selv når stedene i virkeligheten er langt unna hverandre.
 */
function spreadBearings(places: CompassPlace[], orbitRadius: number) {
    const minSep = ((DOT + 4) / orbitRadius) * (180 / Math.PI);
    const items = places.map((p, i) => ({ id: p.id, a: ((p.bearing % 360) + 360) % 360 + i * 1e-3 })).sort((x, y) => x.a - y.a);
    const n = items.length;
    if (n < 2) return new Map(items.map((i) => [i.id, i.a]));
    for (let it = 0; it < 40; it++) {
        let moved = false;
        for (let k = 0; k < n; k++) {
            const a = items[k];
            const b = items[(k + 1) % n];
            let gap = b.a - a.a;
            if (k === n - 1) gap += 360;
            if (gap < minSep) {
                const push = (minSep - gap) / 2 + 0.01;
                a.a -= push;
                b.a += push;
                moved = true;
            }
        }
        if (!moved) break;
    }
    return new Map(items.map((i) => [i.id, ((i.a % 360) + 360) % 360]));
}

/** Vinkel som gir kortest vei fra forrige visning, så skiven ikke spinner rundt ved 359° → 0°. */
function useShortestAngle(target: number, duration = 220) {
    const v = useSharedValue(target);
    useEffect(() => {
        const cur = v.value;
        const delta = ((((target - cur) % 360) + 540) % 360) - 180;
        v.value = withTiming(cur + delta, { duration, easing: Easing.out(Easing.cubic) });
    }, [target, duration, v]);
    return v;
}

/**
 * Kompass i "juster"-stil: en liten skive med N/Ø/S/V som dreier etter retningen telefonen peker, med stedene som
 * nummererte prikker utenfor ringen i riktig retning. Den store pilen står fast og peker alltid dit du ser: snu deg til
 * tallet til stedet havner rett foran pilen, og gå den veien.
 */
export default function Compass({ size, heading, places, arrived, locked }: { size: number; heading: number; places: CompassPlace[]; arrived: boolean; locked?: boolean }) {
    const dial = useShortestAngle(-heading);
    const dialStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${dial.value}deg` }] }));
    const D = size * 0.7; // skivens diameter
    const edge = (size - D) / 2; // avstand fra ytterkant til skiven
    const arrowLen = D * 0.3;
    const orbitRadius = size / 2 - Math.max(2, edge - DOT - 8) - DOT / 2;
    const shown = spreadBearings(places, orbitRadius);
    const color = arrived || locked ? "#3DDC97" : "#FFFFFF";

    return (
        <View style={{ width: size, height: size }}>
            <Animated.View style={[StyleSheet.absoluteFill, dialStyle]}>
                <View style={[styles.disc, { left: edge, top: edge, width: D, height: D, borderRadius: D / 2 }]} />
                {TICKS.map((deg) => {
                    const major = deg % 90 === 0;
                    const mid = deg % 30 === 0;
                    return (
                        <View key={deg} style={[styles.wrap, { width: size, height: size, transform: [{ rotate: `${deg}deg` }] }]}>
                            <View style={{ width: major ? 3 : 1.5, height: major ? 14 : mid ? 10 : 5, marginTop: edge + 5, backgroundColor: major ? "#fff" : "rgba(255,255,255,0.4)", borderRadius: 2 }} />
                        </View>
                    );
                })}
                {([["N", 0], ["Ø", 90], ["S", 180], ["V", 270]] as const).map(([label, deg]) => (
                    <View key={label} style={[styles.wrap, { width: size, height: size, transform: [{ rotate: `${deg}deg` }] }]}>
                        <Upright dial={dial} offset={deg} style={{ marginTop: edge + 24 }}>
                            <Text style={[styles.cardinal, label === "N" && { color: "#FF8A6B" }]}>{label}</Text>
                        </Upright>
                    </View>
                ))}
                {places.map((p) => {
                    const ang = shown.get(p.id) ?? p.bearing;
                    return (
                    <View key={p.id} style={[styles.wrap, { width: size, height: size, transform: [{ rotate: `${ang}deg` }] }]}>
                        <Upright dial={dial} offset={ang} style={{ marginTop: Math.max(2, edge - DOT - 8) }}>
                            <Dot index={p.index} target={p.target} visited={p.visited} locked={!!locked && p.target} />
                        </Upright>
                    </View>
                    );
                })}
            </Animated.View>

            {/* Den store pilen står fast og peker dit telefonen peker. */}
            <View pointerEvents="none" style={[styles.wrap, { width: size, height: size, justifyContent: "flex-start" }]}>
                <View style={{ position: "absolute", top: size / 2 - arrowLen, alignItems: "center" }}>
                    <View style={[styles.head, { borderBottomColor: color }]} />
                    <View style={[styles.shaft, { height: arrowLen - 30, backgroundColor: color }]} />
                </View>
                <View style={[styles.pivot, { top: size / 2 - 6 }]} />
            </View>
        </View>
    );
}

/** Holder innholdet rett og lesbart uansett hvordan skiven dreier: motvekt mot både skivens og plasseringens vinkel. */
function Upright({ dial, offset, style, children }: { dial: SharedValue<number>; offset: number; style?: object; children: React.ReactNode }) {
    const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${-offset - dial.value}deg` }] }));
    return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

function Dot({ index, target, visited, locked }: { index: number; target: boolean; visited: boolean; locked: boolean }) {
    return (
        <View style={styles.dotBox}>
            {locked ? <View style={styles.halo} /> : null}
            <View style={[styles.dot, target && styles.dotTarget, locked && styles.dotLocked, visited && !target && styles.dotVisited]}>
                <Text style={[styles.dotText, target && { color: "#0B2B29" }]}>{visited && !target ? "✓" : index}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    disc: { position: "absolute", backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 2, borderColor: "rgba(255,255,255,0.22)" },
    wrap: { position: "absolute", alignItems: "center" },
    cardinal: { fontSize: 18, fontWeight: "800", color: "#fff" },
    dot: { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: "rgba(255,255,255,0.18)", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.7)", alignItems: "center", justifyContent: "center" },
    dotTarget: { backgroundColor: "#fff", borderColor: "#fff" },
    dotBox: { width: DOT, height: DOT, alignItems: "center", justifyContent: "center" },
    halo: { position: "absolute", width: DOT + 18, height: DOT + 18, borderRadius: (DOT + 18) / 2, borderWidth: 3, borderColor: "#3DDC97", backgroundColor: "rgba(61,220,151,0.22)" },
    dotLocked: { backgroundColor: "#3DDC97", borderColor: "#3DDC97" },
    dotVisited: { backgroundColor: "rgba(61,220,151,0.3)", borderColor: "#3DDC97" },
    dotText: { fontSize: 14, fontWeight: "800", color: "#fff" },
    head: { width: 0, height: 0, borderLeftWidth: 17, borderRightWidth: 17, borderBottomWidth: 30, borderLeftColor: "transparent", borderRightColor: "transparent" },
    shaft: { width: 8, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
    pivot: { position: "absolute", width: 12, height: 12, borderRadius: 6, backgroundColor: "#103B37", borderWidth: 3, borderColor: "#fff" },
});
