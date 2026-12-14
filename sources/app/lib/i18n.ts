import { useCallback, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import dayjs from "@/utils/dayjsConfig";
import "dayjs/locale/en-gb";

/**
 * Appens språk. Alt innhold og all tekst ligger på norsk (i koden og i Sanity); velger brukeren engelsk, oversettes teksten
 * mens den vises (se lib/translate.ts). Valget huskes på telefonen.
 */
export type Lang = "no" | "en";

const KEY = "lang-v1";
let lang: Lang = "no";
const subs = new Set<() => void>();

const apply = () => { try { dayjs.locale(lang === "en" ? "en-gb" : "nb"); } catch { /* ignore */ } };
const emit = () => subs.forEach((s) => s());

AsyncStorage.getItem(KEY).then((v) => {
    if ((v === "en" || v === "no") && v !== lang) { lang = v; apply(); emit(); }
}).catch(() => {});

export const getLang = () => lang;

export function setLang(next: Lang) {
    if (next === lang) return;
    lang = next;
    apply();
    emit();
    AsyncStorage.setItem(KEY, next).catch(() => {});
}

const subscribe = (l: () => void) => { subs.add(l); return () => { subs.delete(l); }; };

/** Appens språk akkurat nå; komponenten tegnes på nytt når det byttes. */
export function useLang(): Lang {
    return useSyncExternalStore(subscribe, getLang, getLang);
}

/** Språkkoden for datoer og tall. */
export const dateLocale = () => (lang === "en" ? "en-GB" : "nb-NO");

/** Bruk: `const t = useT(); t("Lagre")`. Oversetter norsk tekst som ikke står i en <Text>, f.eks. fanenavn og overskrifter. */
export function useT() {
    const l = useLang();
    const v = useTranslationVersion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return useCallback((text: string) => (l === "en" ? translate(text) : text), [l, v]);
}

// Importert til slutt: translate.ts bruker getLang fra denne filen.
import { translate, useTranslationVersion } from "@/lib/translate";
