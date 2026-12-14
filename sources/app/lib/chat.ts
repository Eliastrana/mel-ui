import { connectFunctionsEmulator, getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebaseClient";
import { Platform } from "react-native";
import { getLang } from "@/lib/i18n";

/** What the assistant can show under an answer. Every item comes straight from Sanity via the server, never from the model. */
export type ChatPlace = { id: string; slug: string; title: string; description?: string; imageUrl?: string; kategori?: string; address?: string; phone?: string; latitude?: number; longitude?: number };
export type ChatEvent = { id: string; eventId: string; date: string; title: string; description?: string; imageUrl?: string; location?: string; startsAt: string; endsAt?: string; time: string; endTime?: string };
export type ChatNews = { id: string; slug: string; title: string; excerpt?: string; imageUrl?: string; kategori?: string; publishedAt?: string };
export type ChatLokalinfo = { id: string; slug: string; title: string; ingress?: string; imageUrl?: string; kategori?: string; link?: string; contact?: { name?: string; phone?: string; email?: string } };
export type ChatBooking = { id: string; hytte: "fjellheim" | "urd" | "samfunnssalen"; name: string; from: string; to: string; free: boolean; busyDays: string[] };
export type ChatFerry = { id: string; stop: string; departures: { time: string; day: string; destination: string; realtime: boolean; cancelled: boolean; requestStop: boolean }[] };

export type ChatBlock =
    | { type: "places"; items: ChatPlace[] }
    | { type: "events"; items: ChatEvent[] }
    | { type: "news"; items: ChatNews[] }
    | { type: "lokalinfo"; items: ChatLokalinfo[] }
    | { type: "ferry"; items: ChatFerry[] }
    | { type: "booking"; items: ChatBooking[] };

export type ChatReply = { text: string; blocks: ChatBlock[] };
export type ChatTurn = { role: "user" | "assistant"; content: string };

export const functions = getFunctions(app, "europe-west1");

if (__DEV__ && process.env.EXPO_PUBLIC_FUNCTIONS_EMULATOR === "1") {
    // Android devices need the host machine's address, such as 10.0.2.2 on the Android Studio emulator.
    const host = process.env.EXPO_PUBLIC_FUNCTIONS_EMULATOR_HOST?.trim() || (Platform.OS === "android" ? undefined : "127.0.0.1");
    if (host) connectFunctionsEmulator(functions, host, 5001);
}

const call = httpsCallable<{ messages: ChatTurn[]; lang?: string }, ChatReply>(functions, "askMeloya", { timeout: 70_000 });

/** Sends the conversation so far and returns the answer with the cards to show. Throws an Error with a readable Norwegian message. */
export async function askMeloya(messages: ChatTurn[]): Promise<ChatReply> {
    try {
        return (await call({ messages, lang: getLang() })).data;
    } catch (e: any) {
        const code = String(e?.code ?? "");
        if (code.includes("resource-exhausted") || code.includes("unauthenticated")) throw new Error(e?.message || "Kunne ikke sende spørsmålet.");
        if (code.includes("not-found")) throw new Error("Øyvind er ikke tilgjengelig ennå.");
        throw new Error("Fikk ikke kontakt med Øyvind. Prøv igjen om litt.");
    }
}
