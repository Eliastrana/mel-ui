import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { callFunction } from "@/lib/eventSubmissions";
import { useAuth } from "@/components/auth/AuthProvider";

export type TicketItem = { type: string; qty: number; price: number };

/** «2 Voksen, 2 Barn» */
export const itemsText = (items: TicketItem[]) => items.map((i) => `${i.qty} ${i.type.toLowerCase()}`).join(", ");

export type Ticket = { id: string; eventId: string; date: string; occurrenceId: string; title: string; location: string; startsAt: string; endsAt: string | null; price: number; items: TicketItem[]; count: number; code: string; status: string; holder: string; createdAt: string | null };

// Shared between the event page and the home screen, so a new ticket shows up there at once.
let cache: { uid: string; tickets: Ticket[] } | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** A ticket is shown until six hours after the event ends (or starts, with no end time). */
export const isLive = (t: Ticket) => new Date(t.endsAt ?? t.startsAt).getTime() + 6 * 3600_000 > Date.now();

// Tickets can change on the server (cancelled, merged), so they are fetched again when the app comes back to the front.
let lastFetch = 0;
let watching = false;
let currentUid: string | null = null;
function watchAppState() {
    if (watching) return;
    watching = true;
    AppState.addEventListener("change", (s) => { if (s === "active" && currentUid && Date.now() - lastFetch > 3000) void refreshTickets(currentUid); });
}

export async function refreshTickets(uid: string) {
    currentUid = uid;
    lastFetch = Date.now();
    watchAppState();
    try {
        const { tickets } = await callFunction<{ tickets: Ticket[] }>("myTickets", {});
        cache = { uid, tickets: tickets.map((t) => ({ ...t, items: t.items?.length ? t.items : [{ type: "Billett", qty: 1, price: t.price }], count: t.count || 1 })) };
    } catch {
        if (!cache || cache.uid !== uid) cache = { uid, tickets: [] };
    }
    emit();
}

export function useMyTickets() {
    const { user } = useAuth();
    const uid = user?.uid ?? null;
    const snap = useSyncExternalStore(subscribe, () => cache, () => null);
    useEffect(() => {
        if (!uid) { if (cache) { cache = null; emit(); } return; }
        if (!cache || cache.uid !== uid) void refreshTickets(uid);
    }, [uid]);
    const refresh = useCallback(() => (uid ? refreshTickets(uid) : Promise.resolve()), [uid]);
    const all = snap && snap.uid === uid ? snap.tickets : [];
    return { tickets: all, live: all.filter(isLive), refresh, loaded: !!snap && snap.uid === uid };
}

export type StartPayment =
    | { free: true; id: string; sold: number; capacity: number | null }
    | { free: false; reference: string; redirectUrl: string };

/** Free tickets are issued at once; paid ones return a Vipps address to open (the ticket comes when the payment is done). */
export const startTicketPayment = (eventId: string, date: string, startsAt: string, items: { type: string; qty: number }[]) =>
    callFunction<StartPayment>("startTicketPayment", { eventId, date, startsAt, items });

export type PaymentResult = { status: "paid"; id: string | null } | { status: "pending" } | { status: "failed"; reason: string };

/** Asks the server to check the Vipps payment and issue the ticket. */
export const confirmTicketPayment = async (reference: string, uid: string) => {
    const r = await callFunction<PaymentResult>("confirmTicketPayment", { reference });
    if (r.status === "paid") await refreshTickets(uid);
    return r;
};

export const fetchSold = async (occurrenceIds: string[]) => (await callFunction<{ sold: Record<string, number> }>("ticketCounts", { occurrenceIds })).sold;

// Whether the ticket is pulled out from behind the app (the whole app slides down to show it).
let open = false;
const openListeners = new Set<() => void>();
export const setTicketOpen = (v: boolean) => { if (open !== v) { open = v; openListeners.forEach((l) => l()); } };
export const requestOpenTicket = () => setTicketOpen(true);
export const useTicketOpen = () => useSyncExternalStore((l) => { openListeners.add(l); return () => { openListeners.delete(l); }; }, () => open, () => false);

export type ScanResult = { status: "invalid" } | { status: "valid" | "used" | "cancelled"; justUsed: boolean; usedAt: string | null; onDay: boolean; sandbox?: boolean; entered: number; ticket: { title: string; date: string; startsAt: string; location: string; holder: string; price: number; items: TicketItem[]; count: number } };

/** Admins at the door: look at a ticket, or (use) register the entry. */
export const scanTicket = (code: string, use = false) => callFunction<ScanResult>("scanTicket", { code, use });

/** Undo an entry: the ticket can be used again. */
export const resetTicket = (code: string) => callFunction<ScanResult>("scanTicket", { code, reset: true });

export type Scan = { id: string; holder: string; title: string; date: string; location: string; items: TicketItem[]; count: number; price: number; usedAt: string | null };

/** The entries the signed-in admin has registered at the door, newest first. */
export const myScans = () => callFunction<{ scans: Scan[] }>("myScans", {}).then((r) => r.scans);

/** Whether the signed-in user may use the scanner: an admin, or someone who was given the scanner for an event. */
export function useCanScan() {
    const { user } = useAuth();
    const uid = user?.uid ?? null;
    const [can, setCan] = useState<boolean | null>(null);
    useEffect(() => {
        if (!uid) { setCan(false); return; }
        let live = true;
        callFunction<{ admin: boolean; events: string[] }>("scanAccess", {}).then((r) => live && setCan(r.admin || r.events.length > 0)).catch(() => live && setCan(false));
        return () => { live = false; };
    }, [uid]);
    return can;
}
