import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/chat";
import { getLang } from "@/lib/i18n";
import { STATIC_EN } from "@/lib/staticEn";

/**
 * Oversetter norsk tekst til engelsk mens den vises. Svaret hentes fra en Cloud Function som husker alle oversettelser,
 * så hver tekst oversettes bare én gang for alle brukere. Mens svaret er på vei vises originalen på norsk.
 */
const STORE = "tr-en-v2"; // økt når oversettelser rettes på serveren, så telefonene henter dem på nytt
const MAX_SAVED = 4000;
const call = httpsCallable<{ texts: string[]; lang: "en" }, { translations: (string | null)[] }>(functions, "translateTexts", { timeout: 60_000 });

const memory = new Map<string, string>();
const pending = new Set<string>();
const inflight = new Set<string>();
/** Tekster som ikke ble oversatt (feil eller ikke bufret): ikke prøv igjen med en gang. */
const coolOff = new Map<string, number>();
const COOL_MS = 90_000;
let version = 0;
const subs = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

const bump = () => { version++; subs.forEach((s) => s()); };

AsyncStorage.getItem(STORE).then((raw) => {
    if (!raw) return;
    try {
        for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, string>)) if (!memory.has(k)) memory.set(k, v);
        bump();
    } catch { /* ødelagt cache: start på nytt */ }
}).catch(() => {});

function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
        saveTimer = null;
        const entries = [...memory.entries()].slice(-MAX_SAVED);
        AsyncStorage.setItem(STORE, JSON.stringify(Object.fromEntries(entries))).catch(() => {});
    }, 2000);
}

/** Tekst som ikke trenger oversettelse: tall, klokkeslett, lenker, e-post, enkeltbokstaver. */
export function worthTranslating(core: string) {
    if (core.length < 2 || core.length > 4000) return false;
    if (!/\p{L}{2,}/u.test(core)) return false;
    if (/^(https?:\/\/|www\.)\S+$/i.test(core) || /^\S+@\S+\.\S+$/.test(core)) return false;
    return true;
}

function flush() {
    timer = null;
    if (!pending.size) return;
    const batch: string[] = [];
    let chars = 0;
    for (const t of pending) {
        if (batch.length >= 30 || (batch.length && chars + t.length > 6000)) break;
        batch.push(t); chars += t.length;
    }
    batch.forEach((t) => { pending.delete(t); inflight.add(t); });
    call({ texts: batch, lang: "en" })
        .then(({ data }) => {
            batch.forEach((t, i) => {
                const out = data.translations?.[i];
                if (typeof out === "string") memory.set(t, out); else coolOff.set(t, Date.now() + COOL_MS);
            });
            scheduleSave();
        })
        .catch(() => batch.forEach((t) => coolOff.set(t, Date.now() + COOL_MS)))
        .finally(() => { batch.forEach((t) => inflight.delete(t)); bump(); if (pending.size && !timer) timer = setTimeout(flush, 50); });
}

function want(core: string) {
    if (memory.has(core) || pending.has(core) || inflight.has(core)) return;
    const until = coolOff.get(core);
    if (until && until > Date.now()) return;
    pending.add(core);
    if (!timer) timer = setTimeout(flush, 80);
}

/** Den engelske teksten hvis den finnes, ellers originalen (og oversettelsen bestilles). Mellomrom i endene bevares. */
export function translate(text: string): string {
    if (getLang() !== "en") return text;
    const core = text.trim();
    if (!core || !worthTranslating(core)) return text;
    const hit = STATIC_EN[core] ?? memory.get(core);
    if (hit !== undefined) {
        const lead = text.slice(0, text.length - text.trimStart().length);
        const trail = text.slice(text.trimEnd().length);
        return lead + hit + trail;
    }
    want(core);
    return text;
}

/** Som translate, men venter (opptil `ms`) på svaret. Brukes for dialoger som vises én gang. */
export async function translateNow(texts: string[], ms = 1500): Promise<string[]> {
    if (getLang() !== "en") return texts;
    texts.forEach((t) => translate(t));
    const end = Date.now() + ms;
    const open = () => texts.some((t) => { const c = t.trim(); return c && worthTranslating(c) && !memory.has(c) && !(c in STATIC_EN) && (pending.has(c) || inflight.has(c)); });
    while (open() && Date.now() < end) await new Promise((r) => setTimeout(r, 80));
    return texts.map(translate);
}

const subscribe = (l: () => void) => { subs.add(l); return () => { subs.delete(l); }; };
/** Endrer seg hver gang nye oversettelser har kommet inn, så komponenter kan tegnes på nytt. */
export function useTranslationVersion() {
    return useSyncExternalStore(subscribe, () => version, () => version);
}
