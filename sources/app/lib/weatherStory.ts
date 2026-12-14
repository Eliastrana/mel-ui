/**
 * Turns the current weather into a few plain Norwegian sentences. Parts that are about the weather itself (conditions,
 * temperatures, wind, rain) are marked so they can be drawn in their own style.
 */
export type StoryPart = { text: string; weather?: boolean };

export type StoryInput = {
    now: { temp: number; feels: number; code: number; wind: number; gust: number; dir: number; day: boolean };
    hours: { code: number; pop: number }[];
    high: number;
    low: number;
};

const w = (text: string): StoryPart => ({ text, weather: true });
const t = (text: string): StoryPart => ({ text });
const deg = (n: number) => `${Math.round(n)}°`;

const isWet = (code: number) => code >= 51 && code <= 67 || (code >= 80 && code <= 82) || (code >= 71 && code <= 77) || code === 85 || code === 86 || code >= 95;
const isSnow = (code: number) => (code >= 71 && code <= 77) || code === 85 || code === 86;

const CONDITION: Record<string, string> = {
    clear: "klarvær", clearNight: "klar natt", mostlyClear: "lettskyet", partly: "delvis skyet", cloudy: "skyet",
    fog: "tåke", drizzle: "yr", rain: "regn", showers: "regnbyger", snow: "snø", thunder: "torden",
};

function condition(code: number, day: boolean) {
    if (code === 0) return day ? CONDITION.clear : CONDITION.clearNight;
    if (code === 1) return CONDITION.mostlyClear;
    if (code === 2) return CONDITION.partly;
    if (code === 3) return CONDITION.cloudy;
    if (code === 45 || code === 48) return CONDITION.fog;
    if (code >= 51 && code <= 57) return CONDITION.drizzle;
    if (code >= 80 && code <= 82) return CONDITION.showers;
    if (code >= 61 && code <= 67) return CONDITION.rain;
    if (isSnow(code)) return CONDITION.snow;
    if (code >= 95) return CONDITION.thunder;
    return CONDITION.cloudy;
}

/** The Norwegian wind scale (m/s). */
function windWord(ms: number) {
    if (ms < 1.6) return "vindstille";
    if (ms < 3.4) return "svak vind";
    if (ms < 5.5) return "lett bris";
    if (ms < 8) return "laber bris";
    if (ms < 10.8) return "frisk bris";
    if (ms < 13.9) return "liten kuling";
    if (ms < 17.2) return "stiv kuling";
    if (ms < 20.8) return "sterk kuling";
    return "storm";
}

const DIRECTIONS = ["nord", "nordøst", "øst", "sørøst", "sør", "sørvest", "vest", "nordvest"];
const from = (d: number) => DIRECTIONS[Math.round((((d % 360) + 360) % 360) / 45) % 8];

const hoursWord = (n: number) => (n <= 1 ? "en times tid" : `${n} timer`);

export function weatherStory({ now, hours }: StoryInput, events?: number | null): StoryPart[] {
    const parts: StoryPart[] = [];
    const sentence = (...p: StoryPart[]) => parts.push(...p, t(" "));

    // How it is now, with the wind only when it is worth mentioning.
    const windy = now.wind >= 5.5;
    sentence(t("Ute er det "), w(condition(now.code, now.day)), t(" og "), w(deg(now.temp)), ...(windy ? [t(", med "), w(`${windWord(now.wind)} fra ${from(now.dir)}`)] : []), t("."));

    // What changes soon.
    const wetNow = isWet(now.code);
    const next = hours.findIndex((h) => (wetNow ? !(isWet(h.code) && h.pop >= 40) : isWet(h.code) && h.pop >= 40));
    if (next >= 0) {
        if (wetNow) sentence(w(`Det letter om ${hoursWord(next + 1)}`), t("."));
        else sentence(w(`${isSnow(hours[next].code) ? "Snø" : "Regn"} om ${hoursWord(next + 1)}`), t("."));
    }

    // What is on today.
    if (typeof events === "number") {
        sentence(t(events === 0 ? "Ingen arrangementer i dag." : events === 1 ? "Det skjer ett arrangement i dag." : `Det skjer ${events} arrangementer i dag.`));
    }

    // Drop the trailing space.
    if (parts.length && parts[parts.length - 1].text === " ") parts.pop();
    return parts;
}
