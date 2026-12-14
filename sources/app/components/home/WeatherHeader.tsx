import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, type ColorValue } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Palette } from "@/constants/theme";
import Glyph from "@/components/ui/Glyph";
import Reveal from "@/components/ui/Reveal";
import { Tappable } from "@/components/ui/kit";
import { greetingForHour, useFirstName } from "@/components/GreetingCard";
import { weatherStory } from "@/lib/weatherStory";
import { useTodayEventCount } from "@/lib/todayEvents";

// Same spot as the website's navbar: Open-Meteo for the weather.
const LAT = 66.8233;
const LON = 13.4076;
const REFRESH_MS = 10 * 60 * 1000;

type Icon = { sf: React.ComponentProps<typeof Glyph>["sf"]; material: React.ComponentProps<typeof Glyph>["material"] };

/** WMO weather code -> Norwegian text and an icon. */
function describe(code: number, day: boolean): { text: string } & Icon {
    if (code === 0) return day ? { text: "Klarvær", sf: "sun.max.fill", material: "wb-sunny" } : { text: "Klar natt", sf: "moon.stars.fill", material: "nights-stay" };
    if (code === 1 || code === 2) return { text: code === 1 ? "Lettskyet" : "Delvis skyet", ...(day ? { sf: "cloud.sun.fill", material: "wb-cloudy" } : { sf: "cloud.moon.fill", material: "nights-stay" }) } as any;
    if (code === 3) return { text: "Skyet", sf: "cloud.fill", material: "cloud" };
    if (code === 45 || code === 48) return { text: "Tåke", sf: "cloud.fog.fill", material: "foggy" };
    if (code >= 51 && code <= 57) return { text: "Yr", sf: "cloud.drizzle.fill", material: "grain" };
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { text: code >= 80 ? "Regnbyger" : "Regn", sf: "cloud.rain.fill", material: "water-drop" };
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { text: "Snø", sf: "cloud.snow.fill", material: "ac-unit" };
    if (code >= 95) return { text: "Torden", sf: "cloud.bolt.rain.fill", material: "flash-on" };
    return { text: "Skyet", sf: "cloud.fill", material: "cloud" };
}

const hhmm = (iso?: string) => (iso ? iso.slice(11, 16) : "–");

type Weather = {
  now: { temp: number; feels: number; code: number; wind: number; gust: number; dir: number; rain: number; humidity: number; day: boolean };
  hours: { time: string; temp: number; code: number; pop: number; day: boolean }[];
  high: number; low: number; sunrise?: string; sunset?: string; uv?: number;
};

function useData() {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const getJson = async (url: string) => {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 10000);
          try {
            const res = await fetch(url, { signal: ctrl.signal });
            return await res.json();
          } finally { clearTimeout(t); }
        };
        const w = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,relative_humidity_2m,is_day&hourly=temperature_2m,weather_code,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&wind_speed_unit=ms&timezone=Europe%2FOslo&forecast_days=2`);
        if (!live) return;
        const c = w.current;
        const sunrise = w.daily.sunrise?.[0] as string | undefined;
        const sunset = w.daily.sunset?.[0] as string | undefined;
        const isDay = (t: string) => (sunrise && sunset ? t.slice(11, 16) >= hhmm(sunrise) && t.slice(11, 16) < hhmm(sunset) : true);
        const nowHour = String(c.time).slice(0, 13) + ":00";
        const start = Math.max(0, (w.hourly.time as string[]).indexOf(nowHour));
        setWeather({
          now: { temp: c.temperature_2m, feels: c.apparent_temperature, code: c.weather_code, wind: c.wind_speed_10m, gust: c.wind_gusts_10m, dir: c.wind_direction_10m, rain: c.precipitation, humidity: c.relative_humidity_2m, day: !!c.is_day },
          hours: (w.hourly.time as string[]).slice(start + 1, start + 13).map((t, i) => ({ time: t, temp: w.hourly.temperature_2m[start + 1 + i], code: w.hourly.weather_code[start + 1 + i], pop: w.hourly.precipitation_probability[start + 1 + i] ?? 0, day: isDay(t) })),
          high: w.daily.temperature_2m_max[0], low: w.daily.temperature_2m_min[0], sunrise, sunset, uv: w.daily.uv_index_max?.[0],
        });
        setFailed(false);
      } catch {
        if (live) setFailed(true);
      }
    };
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => { live = false; clearInterval(id); };
  }, [attempt]);

  return { weather, failed, retry: () => { setFailed(false); setAttempt((a) => a + 1); } };
}

/** Frontpage header: a greeting and the weather told in words. */
export default function WeatherHeader({ topInset = 0 }: { topInset?: number }) {
  const { weather, failed, retry } = useData();
  const name = useFirstName();
  const events = useTodayEventCount();
  const story = useMemo(() => (weather ? weatherStory({ now: weather.now, hours: weather.hours, high: weather.high, low: weather.low }, events) : []), [weather, events]);

  // The top tint is the app's green, whatever the weather.
  const palette: [ColorValue, ColorValue] = [Palette.accentSoft, Palette.background];

  if (failed && !weather) {
    return (
      <View style={{ paddingTop: topInset + 24, paddingHorizontal: 20, paddingBottom: 12, gap: 8 }}>
        <Text style={styles.cond}>Kunne ikke hente været</Text>
        <Tappable accessibilityRole="button" onPress={retry}><Text style={styles.retry}>Prøv igjen</Text></Tappable>
      </View>
    );
  }
  // While the weather loads the same gradient is drawn, so the top of the screen never flashes a flat block of colour.
  if (!weather) return <LinearGradient colors={palette} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={[styles.card, { paddingTop: topInset + 18, minHeight: topInset + 330 }]} />;

  const { now, hours } = weather;
  const d = describe(now.code, now.day);

  return (
    <LinearGradient colors={palette} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={[styles.card, { paddingTop: topInset + 18 }]} accessible accessibilityLabel={`${d.text}, ${Math.round(now.temp)} grader. Føles som ${Math.round(now.feels)}.`}>
      <StatusBar style="dark" />

      {/* The greeting, then the weather told in words; the parts about the weather itself stand out. */}
      <View style={styles.story}>
        <Reveal delay={0}><Glyph sf={d.sf} material={d.material} size={72} color={Palette.accent} /></Reveal>
        <Reveal delay={80}><Text style={styles.greeting} accessibilityRole="header">
          {greetingForHour(new Date().getHours())}
          {name ? <Text style={styles.greetingName}>{`\n${name}`}</Text> : null}
        </Text></Reveal>
        <Reveal delay={160}>
          <Text style={styles.storyText}>
            {story.map((p, i) => (p.weather ? <Text key={i} style={styles.weatherPart}>{p.text}</Text> : p.text))}
          </Text>
        </Reveal>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 20, paddingBottom: 22, gap: 16, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, borderCurve: "continuous", overflow: "hidden" },
  cond: { fontSize: 20, fontWeight: "700", color: Palette.ink, marginTop: -2 },

  retry: { fontSize: 16, fontWeight: "700", color: Palette.accent },

  story: { gap: 14 },
  // Redaction throughout: a large bold greeting with the name in the accent colour, then the weather as a short paragraph.
  greeting: { fontFamily: "Redaction-Bold", fontSize: 50, lineHeight: 52, letterSpacing: -1, color: Palette.ink },
  greetingName: { fontFamily: "Redaction-Bold", color: Palette.accent },
  storyText: { fontFamily: "Redaction-Bold", fontSize: 24, lineHeight: 29, color: Palette.ink },
  // Weather words get their own look: the accent colour.
  weatherPart: { fontFamily: "Redaction-Bold", color: Palette.accent },

});
