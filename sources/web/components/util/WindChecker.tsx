"use client";

import { useEffect, useMemo, useState } from "react";

type WeatherPayload = {
    current?: {
        time?: string;
        temperature_2m?: number;
        wind_speed_10m?: number;
        wind_direction_10m?: number;
        wind_gusts_10m?: number;
    };
    hourly?: {
        time?: string[];
        wind_speed_10m?: number[];
        wind_gusts_10m?: number[];
        temperature_2m?: number[];
    };
};

function degToCompass(deg?: number) {
    if (typeof deg !== "number") return "—";
    const dirs = ["N", "NØ", "Ø", "SØ", "S", "SV", "V", "NV"];
    const idx = Math.round(deg / 45) % 8;
    return dirs[idx];
}

function fmtTime(iso?: string) {
    if (!iso) return "—";
    return new Date(iso).toLocaleTimeString("nb-NO", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });
}

function findNearestIndex(times: string[] | undefined, targetISO: string | undefined) {
    if (!times?.length || !targetISO) return 0;
    const target = new Date(targetISO).getTime();
    let bestIdx = 0;
    let bestDiff = Infinity;

    for (let i = 0; i < times.length; i++) {
        const t = new Date(times[i]).getTime();
        const diff = Math.abs(t - target);
        if (diff < bestDiff) {
            bestDiff = diff;
            bestIdx = i;
        }
    }
    return bestIdx;
}

// ---------- Color helpers (severity bg + readable text) ----------
function clamp(n: number, min: number, max: number) {
    return Math.max(min, Math.min(max, n));
}

function hexToRgb(hex: string) {
    const h = hex.replace("#", "");
    const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    const num = parseInt(full, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r: number, g: number, b: number) {
    const toHex = (v: number) => v.toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function lerp(a: number, b: number, t: number) {
    return a + (b - a) * t;
}

function lerpColor(c1: string, c2: string, t: number) {
    const A = hexToRgb(c1);
    const B = hexToRgb(c2);
    return rgbToHex(
        Math.round(lerp(A.r, B.r, t)),
        Math.round(lerp(A.g, B.g, t)),
        Math.round(lerp(A.b, B.b, t))
    );
}

function mix(c1: string, c2: string, t: number) {
    return lerpColor(c1, c2, clamp(t, 0, 1));
}

// WCAG-ish contrast helpers
function srgbToLinear(v: number) {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string) {
    const { r, g, b } = hexToRgb(hex);
    const R = srgbToLinear(r);
    const G = srgbToLinear(g);
    const B = srgbToLinear(b);
    return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrastRatio(bg: string, fg: string) {
    const L1 = relativeLuminance(bg);
    const L2 = relativeLuminance(fg);
    const lighter = Math.max(L1, L2);
    const darker = Math.min(L1, L2);
    return (lighter + 0.05) / (darker + 0.05);
}

function pickReadableText(bg: string) {
    const dark = "#0b1220"; // near-slate-950
    const light = "#ffffff";
    const cDark = contrastRatio(bg, dark);
    const cLight = contrastRatio(bg, light);
    return cDark >= cLight ? dark : light;
}

/**
 * Base severity hue by wind speed (m/s)
 * 0  -> light green
 * 10 -> yellow
 * 20 -> red
 * 35 -> dark red
 */
function windSeverityHue(speed?: number) {
    if (typeof speed !== "number") return "#94a3b8"; // slate-ish fallback
    const s = clamp(speed, 0, 35);

    const stops = [
        { s: 0, c: "#86efac" }, // light green
        { s: 10, c: "#facc15" }, // yellow
        { s: 20, c: "#ef4444" }, // red
        { s: 35, c: "#7f1d1d" }, // dark red
    ];

    for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i];
        const b = stops[i + 1];
        if (s >= a.s && s <= b.s) {
            const t = (s - a.s) / (b.s - a.s);
            return lerpColor(a.c, b.c, t);
        }
    }
    return stops[stops.length - 1].c;
}

function severityValue(wind?: number, gust?: number) {
    // Bruk max(wind, gust) så kortene blir “ærlige” på kastene også
    const w = typeof wind === "number" ? wind : 0;
    const g = typeof gust === "number" ? gust : 0;
    return Math.max(w, g);
}

function windCardTheme(sev: number | undefined, isDark: boolean) {
    const hue = windSeverityHue(sev);

    // Tinted bg for readability
    const bg = isDark ? mix(hue, "#0b0b0b", 0.78) : mix(hue, "#ffffff", 0.84);
    const border = isDark ? mix(hue, "#0b0b0b", 0.55) : mix(hue, "#ffffff", 0.55);

    const text = pickReadableText(bg);
    const muted = mix(text, bg, 0.35);

    return { bg, border, text, muted };
}
// ---------------------------------------------------------------

export default function WindChecker({
                                        latitude = 66.82330379293023,
                                        longitude = 13.407559450744314,
                                        hoursAhead = 6,
                                    }: {
    latitude?: number;
    longitude?: number;
    hoursAhead?: number;
}) {
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState<string | null>(null);
    const [data, setData] = useState<WeatherPayload | null>(null);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    // Detect dark mode via <html class="dark">
    const [isDark, setIsDark] = useState(false);
    useEffect(() => {
        const read = () => setIsDark(document.documentElement.classList.contains("dark"));
        read();

        const obs = new MutationObserver(read);
        obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        return () => obs.disconnect();
    }, []);

    const fetchWeather = async () => {
        try {
            setLoading(true);
            setErr(null);

            const url =
                `https://api.open-meteo.com/v1/forecast` +
                `?latitude=${latitude}` +
                `&longitude=${longitude}` +
                `&timezone=auto` +
                `&wind_speed_unit=ms` +
                `&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
                `&hourly=wind_speed_10m,wind_gusts_10m,temperature_2m` +
                `&forecast_days=1`;

            const res = await fetch(url, { cache: "no-store" });
            if (!res.ok) throw new Error("Failed to fetch weather data");

            const json: WeatherPayload = await res.json();
            setData(json);
            setLastUpdated(new Date());
        } catch (e) {
            console.error(e);
            setErr("Kunne ikke hente værdata akkurat nå.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWeather();
        const id = setInterval(fetchWeather, 10 * 60 * 1000);
        return () => clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [latitude, longitude]);

    const current = data?.current;
    const wind = current?.wind_speed_10m;
    const gust = current?.wind_gusts_10m;
    const temp = current?.temperature_2m;
    const dirDeg = current?.wind_direction_10m;

    const currentSeverity = severityValue(wind, gust);
    const currentTheme = windCardTheme(
        typeof currentSeverity === "number" ? currentSeverity : undefined,
        isDark
    );

    const hourlyForecast = useMemo(() => {
        const times = data?.hourly?.time ?? [];
        const speeds = data?.hourly?.wind_speed_10m ?? [];
        const gusts = data?.hourly?.wind_gusts_10m ?? [];
        const temps = data?.hourly?.temperature_2m ?? [];
        const nowISO = current?.time;

        const startIdx = findNearestIndex(times, nowISO);
        const sliceCount = Math.max(1, hoursAhead);

        const rows: { time: string; wind?: number; gust?: number; temp?: number }[] = [];
        for (let i = startIdx + 1; i < Math.min(startIdx + 1 + sliceCount, times.length); i++) {
            rows.push({
                time: times[i],
                wind: speeds[i],
                gust: gusts[i],
                temp: temps[i],
            });
        }
        return rows;
    }, [data, current?.time, hoursAhead]);

    return (
        <section className="w-full rounded-3xl bg-white/70 dark:bg-[#0f2f2d]/70 backdrop-blur-xl border border-black/10 dark:border-white/10  overflow-hidden">
            {/* Header */}
            <div className="flex items-start justify-between p-6">
                <div>
                    <p className="text-xs uppercase tracking-wider text-black/50 dark:text-white/50">
                        Vind & temperatur
                    </p>
                    <h2 className="text-xl font-semibold text-black/90 dark:text-white">Blåser det nå?</h2>
                    <p className="mt-1 text-sm text-black/60 dark:text-white/60">
                        {current?.time ? `Tid: ${fmtTime(current.time)}` : "—"}
                        {lastUpdated
                            ? ` · Oppdatert: ${lastUpdated.toLocaleTimeString("nb-NO", {
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: false,
                            })}`
                            : ""}
                    </p>
                </div>

                <button
                    onClick={fetchWeather}
                    className="rounded-full px-4 py-2 text-sm font-medium bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 transition"
                >
                    {loading ? "Henter…" : "Oppdater"}
                </button>
            </div>

            {/* Body */}
            <div className="px-6 pb-6">
                {err && (
                    <div className="mb-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-200">
                        {err}
                    </div>
                )}

                <div className="grid grid-cols-1  gap-4">
                    {/* Big wind card (severity background) */}
                    <div
                        className="md:col-span-2 rounded-3xl p-5 border"
                        style={{
                            backgroundColor: currentTheme.bg,
                            borderColor: currentTheme.border,
                            color: currentTheme.text,
                        }}
                    >
                        <p className="text-sm" style={{ color: currentTheme.muted }}>
                            Vind
                        </p>

                        <div className="mt-2 flex items-end gap-3">
                            {/* REQUIRED: wind speed text-6xl */}

                            <div className="text-6xl font-semibold tracking-tight tabular-nums">
                              🌬️  {typeof wind === "number" ? wind.toFixed(1) : "—"}
                            </div>
                            <div className="pb-2 text-lg font-medium" style={{ color: currentTheme.muted }}>
                                m/s
                            </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2 text-sm">
              <span
                  className="rounded-full px-3 py-1 border"
                  style={{
                      borderColor: mix(currentTheme.text, currentTheme.bg, 0.75),
                      backgroundColor: mix(currentTheme.bg, "#ffffff", isDark ? 0.03 : 0.25),
                      color: currentTheme.text,
                  }}
              >
                Retning: {degToCompass(dirDeg)}{" "}
                  {typeof dirDeg === "number" ? `(${Math.round(dirDeg)}°)` : ""}
              </span>

                            <span
                                className="rounded-full px-3 py-1 border"
                                style={{
                                    borderColor: mix(currentTheme.text, currentTheme.bg, 0.75),
                                    backgroundColor: mix(currentTheme.bg, "#ffffff", isDark ? 0.03 : 0.25),
                                    color: currentTheme.text,
                                }}
                            >
                Kast: {typeof gust === "number" ? `${gust.toFixed(1)} m/s` : "—"}
              </span>

                {/*            <span*/}
                {/*                className="rounded-full px-3 py-1 border"*/}
                {/*                style={{*/}
                {/*                    borderColor: mix(currentTheme.text, currentTheme.bg, 0.75),*/}
                {/*                    backgroundColor: mix(currentTheme.bg, "#ffffff", isDark ? 0.03 : 0.25),*/}
                {/*                    color: currentTheme.text,*/}
                {/*                }}*/}
                {/*            >*/}
                {/*Alvorlighet:{" "}*/}
                {/*                <span className="font-semibold">*/}
                {/*  {typeof currentSeverity === "number"*/}
                {/*      ? currentSeverity < 8*/}
                {/*          ? "Lav"*/}
                {/*          : currentSeverity < 14*/}
                {/*              ? "Moderat"*/}
                {/*              : currentSeverity < 20*/}
                {/*                  ? "Høy"*/}
                {/*                  : "Ekstrem"*/}
                {/*      : "—"}*/}
                {/*</span>*/}
              {/*</span>*/}
                        </div>
                    </div>
                </div>

                {/* Hourly forecast */}
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {hourlyForecast.length ? (
                            hourlyForecast.map((r, idx) => {
                                const sev = severityValue(r.wind, r.gust);
                                const theme = windCardTheme(sev, isDark);

                                return (
                                    <div
                                        key={`${r.time}-${idx}`}
                                        className="rounded-2xl p-3 border"
                                        style={{
                                            backgroundColor: theme.bg,
                                            borderColor: theme.border,
                                            color: theme.text,
                                        }}
                                    >
                                        <p className="text-xs" style={{ color: theme.muted }}>
                                            {fmtTime(r.time)}
                                        </p>

                                        <p className="mt-1 text-base font-semibold tabular-nums">
                                            {typeof r.wind === "number" ? `${r.wind.toFixed(1)} m/s` : "—"}
                                        </p>

                                        {/* ✅ kast for neste timer */}
                                        <p className="text-xs tabular-nums" style={{ color: theme.muted }}>
                                            Kast: {typeof r.gust === "number" ? `${r.gust.toFixed(1)} m/s` : "—"}
                                        </p>

                                    </div>
                                );
                            })
                        ) : (
                            <p className="text-sm text-black/60 dark:text-white/60">
                                {loading ? "Laster…" : "Ingen timesdata tilgjengelig."}
                            </p>
                        )}
                </div>

            </div>
        </section>
    );
}
