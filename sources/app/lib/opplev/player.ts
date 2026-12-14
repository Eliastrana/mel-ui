import { AppState } from "react-native";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import * as Notifications from "expo-notifications";
import { useSyncExternalStore } from "react";
import type { Opplev } from "@/lib/queries/opplev";

/**
 * Én global lydspiller for "Opplev Øya". Den lever utenfor React, slik at Lydvandring kan starte lyd fra en
 * bakgrunnsoppgave mens telefonen er låst. Skjermene leser tilstanden med `usePlayer()`.
 */
export type PlayerState = {
    loc: Pick<Opplev, "slug" | "title" | "imageUrl" | "lyrics" | "moments"> | null;
    playing: boolean;
    position: number;
    duration: number;
    /** Bildet som akkurat nå skal vises (et "øyeblikk" i lyden). */
    moment: { imageUrl?: string | null; caption?: string | null; prompt?: string | null } | null;
    finished: boolean;
};

let state: PlayerState = { loc: null, playing: false, position: 0, duration: 0, moment: null, finished: false };
const listeners = new Set<() => void>();
const set = (patch: Partial<PlayerState>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};
export const usePlayer = () => useSyncExternalStore(subscribe, () => state, () => state);
export const playerState = () => state;

let player: AudioPlayer | null = null;
let sub: { remove: () => void } | null = null;
let shown = new Set<number>();
let modeSet = false;

export async function prepareAudioMode() {
    if (modeSet) return;
    modeSet = true;
    await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" }).catch(() => {});
}

function release() {
    try { sub?.remove(); } catch {}
    sub = null;
    // Stopp lyden som spilles før spilleren fjernes, så to historier aldri spilles samtidig.
    try { player?.pause(); player?.clearLockScreenControls(); } catch {}
    try { player?.remove(); } catch {}
    player = null;
}

// Hver ny avspilling får et løpenummer, så en eldre som ennå venter (klokkelyden) ikke starter etter en nyere.
let current = 0;

async function announceMoment(m: NonNullable<PlayerState["moment"]>, slug: string) {
    // Er appen ikke i forgrunnen (telefonen er låst), gir et varsel beskjed om å åpne telefonen og se bildet.
    if (AppState.currentState === "active") return;
    await Notifications.scheduleNotificationAsync({
        content: { title: m.prompt || "Åpne telefonen og se bildet", body: m.caption || undefined, data: { type: "opplev", slug } },
        trigger: null,
    }).catch(() => {});
}

function onStatus(slug: string, moments: Opplev["moments"]) {
    return (s: { currentTime: number; duration: number; playing: boolean; didJustFinish: boolean }) => {
        const patch: Partial<PlayerState> = { position: s.currentTime, duration: s.duration || state.duration, playing: s.playing };
        if (s.didJustFinish) { patch.finished = true; patch.playing = false; }
        // Siste øyeblikk som har startet, vises til neste kommer.
        const list = (moments ?? []).filter((m) => m.imageUrl);
        let current: PlayerState["moment"] = state.moment;
        for (const m of list) {
            if (s.currentTime >= m.start && !shown.has(m.start)) {
                shown.add(m.start);
                current = m;
                void announceMoment(m, slug);
            }
        }
        patch.moment = current;
        set(patch);
    };
}

/** Spiller en lokasjon. `chime` spiller en liten lyd før historien (brukes av Lydvandring). */
export async function playLocation(loc: Opplev, opts: { chime?: boolean } = {}) {
    if (!loc.audioUrl) return false;
    await prepareAudioMode();
    // Samme lokasjon som allerede spilles: bare fortsett.
    if (state.loc?.slug === loc.slug && player) {
        player.play();
        return true;
    }
    const mine = ++current;
    release();
    shown = new Set();
    set({ loc: { slug: loc.slug, title: loc.title, imageUrl: loc.imageUrl, lyrics: loc.lyrics, moments: loc.moments }, playing: false, position: 0, duration: 0, moment: null, finished: false });

    if (opts.chime) {
        const bell = createAudioPlayer(require("@/assets/audio/chime.wav"));
        bell.play();
        await new Promise((r) => setTimeout(r, 1800));
        try { bell.remove(); } catch {}
        if (mine !== current) return false; // en nyere avspilling har tatt over
    }

    const p = createAudioPlayer({ uri: loc.audioUrl }, { updateInterval: 250 });
    player = p;
    sub = p.addListener("playbackStatusUpdate", onStatus(loc.slug, loc.moments) as any);
    try { p.setActiveForLockScreen(true, { title: loc.title, artist: "Opplev Øya", artworkUrl: loc.imageUrl ?? undefined }); } catch {}
    p.play();
    return true;
}

export function togglePlay() {
    if (!player) return;
    if (state.finished) { player.seekTo(0); set({ finished: false }); shown = new Set(); player.play(); return; }
    if (player.playing) player.pause(); else player.play();
}
export const seekTo = (sec: number) => { try { player?.seekTo(Math.max(0, sec)); } catch {} };
export const skip = (delta: number) => seekTo((player?.currentTime ?? 0) + delta);
export function stopPlayer() {
    try { player?.pause(); player?.clearLockScreenControls(); } catch {}
    release();
    set({ loc: null, playing: false, position: 0, duration: 0, moment: null, finished: false });
}
