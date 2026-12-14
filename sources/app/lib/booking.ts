import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import groq from "groq";
import { db } from "@/lib/firebaseClient";
import { sanityLive } from "@/lib/sanity";
import { useAuth } from "@/components/auth/AuthProvider";
import { callFunction } from "@/lib/eventSubmissions";
import dayjs from "@/utils/dayjsConfig";

export type HytteId = "fjellheim" | "urd" | "samfunnssalen";
export type Hytte = { id: HytteId; name: string; sanityType: string; sf: string; material: string; blurb: string; /** A web address, or a bundled photo (require). */ image?: string | number; prices: { label: string; value: string }[]; priceNote?: string };

/** The two cabins. Each has its own booking document type in Sanity. */
export const HYTTER: Hytte[] = [
    { id: "fjellheim", name: "Fjellheimen", sanityType: "datePage", sf: "house.fill", material: "cabin", blurb: "Se ledige datoer og send forespørsel", image: "https://cdn.sanity.io/images/xgkg5u87/production/d531e02cbc57c9908f807e08f54f2edf1003ffe7-2048x1536.jpg", prices: [{ label: "Adresse på Meløya", value: "300 kr pr døgn" }, { label: "Alle andre", value: "700 kr pr døgn" }] },
    { id: "urd", name: "Urd", sanityType: "datePageUrd", sf: "house.fill", material: "cabin", blurb: "Se ledige datoer og send forespørsel", image: "https://cdn.sanity.io/images/xgkg5u87/production/0fb8d5cf7951ecb0fd411bfc613f7be24911e0a4-4000x3000.jpg", prices: [{ label: "Dag, medlem", value: "700 kr" }, { label: "Dag, ikke medlem", value: "1 000 kr" }, { label: "Helg, medlem", value: "1 400 kr" }, { label: "Helg, ikke medlem", value: "2 000 kr" }], priceNote: "Urd er klubbhuset til Meløy ungdoms- og idrettslag." },
    { id: "samfunnssalen", name: "Samfunnssalen", sanityType: "datePageSamfunnssalen", sf: "building.2.fill", material: "apartment", blurb: "Se ledige datoer og send forespørsel", image: require("@/assets/images/samfunnssalen.jpg"), prices: [{ label: "Salen og kjøkkenet", value: "500 kr" }, { label: "Bare salen", value: "250 kr" }, { label: "Salen og kjøkkenet, flere dager", value: "1 000 kr" }] },
];
export const hytteById = (id: string) => HYTTER.find((h) => h.id === id);

type PriceRow = { label: string; value: string };

/** Prices and the short text above the calendar come from the `bookingInfo` document in Sanity; the built-in ones are used until it exists. */
export function useBookingPrices(h: Hytte | undefined): { prices: PriceRow[]; note?: string; reload: () => void } {
    const [doc, setDoc] = useState<any | null>(null);
    const [tick, setTick] = useState(0);
    useEffect(() => {
        let live = true;
        sanityLive.fetch<any>(groq`*[_type == "bookingInfo" && !(_id in path("drafts.**"))][0]{ fjellheimPriser, fjellheimNote, urdPriser, urdNote, samfunnssalenPriser, samfunnssalenNote }`).then((d) => live && setDoc(d ?? null)).catch(() => {});
        return () => { live = false; };
    }, [tick]);
    const reload = () => setTick((t) => t + 1);
    if (!h) return { prices: [], reload };
    const list = doc?.[`${h.id}Priser`];
    if (!doc || !Array.isArray(list)) return { prices: h.prices, note: h.priceNote, reload };
    return { prices: list.filter((p: any) => p?.label && p?.value) as PriceRow[], note: doc[`${h.id}Note`]?.trim() || undefined, reload };
}

const TZ = "Europe/Oslo";
export const dayKey = (d: string | Date) => dayjs(d).tz(TZ).format("YYYY-MM-DD");

export type Span = { _id: string; startDate: string; endDate: string };

/** Every booked day (YYYY-MM-DD, both ends included) from today on, for one cabin. Read live so a new booking shows at once. */
export async function fetchBusyDays(h: Hytte): Promise<Set<string>> {
    const from = dayjs().tz(TZ).subtract(1, "day").toISOString();
    const spans = await sanityLive.fetch<Span[]>(groq`*[_type == $t && endDate >= $from]{ _id, startDate, endDate }`, { t: h.sanityType, from });
    const out = new Set<string>();
    for (const s of spans ?? []) {
        let d = dayjs(s.startDate).tz(TZ).startOf("day");
        const end = dayjs(s.endDate).tz(TZ).startOf("day");
        for (let i = 0; i < 400 && !d.isAfter(end, "day"); i++) { out.add(d.format("YYYY-MM-DD")); d = d.add(1, "day"); }
    }
    return out;
}

export type Booking = { _id: string; title: string; description?: string; startDate: string; endDate: string };

/** The upcoming bookings of one cabin (read live). */
export const fetchBookings = (h: Hytte) =>
    sanityLive.fetch<Booking[]>(groq`*[_type == $t && endDate >= $from] | order(startDate asc){ _id, title, description, startDate, endDate }`, { t: h.sanityType, from: dayjs().tz(TZ).subtract(1, "day").toISOString() });

/** fjellheim_admin only: remove a booking so the days are free again. */
export const deleteBookingNow = (hytte: HytteId, id: string, requestId?: string) => callFunction<{ status: string }>("deleteBookingAsAdmin", { hytte, id, requestId });

export type BookingRequest = {
    id: string;
    hytte: HytteId;
    name: string;
    phone?: string;
    message?: string;
    /** YYYY-MM-DD, both days included. */
    startDate: string;
    endDate: string;
    submittedBy: string;
    submitterPhoto?: string;
    status: "pending" | "approved" | "rejected" | "cancelled";
    sanityId?: string | null;
    reviewedByName?: string;
    reviewedAt?: Date;
    createdAt?: Date;
};

const fromDoc = (d: any): BookingRequest => {
    const v = d.data();
    return { id: d.id, ...v, createdAt: v.createdAt?.toDate?.(), reviewedAt: v.reviewedAt?.toDate?.() } as BookingRequest;
};

export async function submitBooking(uid: string, input: { hytte: HytteId; name: string; phone: string; message: string; startDate: string; endDate: string }, photoURL?: string | null) {
    const data: Record<string, unknown> = {
        hytte: input.hytte,
        name: input.name.trim().slice(0, 80),
        startDate: input.startDate,
        endDate: input.endDate,
        submittedBy: uid,
        status: "pending",
        createdAt: serverTimestamp(),
    };
    if (input.phone.trim()) data.phone = input.phone.trim().slice(0, 30);
    if (input.message.trim()) data.message = input.message.trim().slice(0, 1000);
    if (photoURL) data.submitterPhoto = photoURL;
    await addDoc(collection(db, "bookingRequests"), data);
}

export const deleteBookingRequest = (id: string) => deleteDoc(doc(db, "bookingRequests", id));

/** One role per place: fjellheim_admin, urd_admin, samfunnssalen_admin (a doc in `roles/{role}/members/{uid}`). */
export const roleOf = (h: HytteId) => `${h}_admin`;

/** The places the signed-in user is an admin for. */
export function useAdminHytter(): HytteId[] {
    const { user } = useAuth();
    const uid = user?.uid;
    const [has, setHas] = useState<Partial<Record<HytteId, boolean>>>({});
    useEffect(() => {
        if (!uid) { setHas({}); return; }
        const offs = HYTTER.map((h) => onSnapshot(doc(db, "roles", roleOf(h.id), "members", uid), (s) => setHas((c) => ({ ...c, [h.id]: s.exists() })), () => setHas((c) => ({ ...c, [h.id]: false }))));
        return () => offs.forEach((off) => off());
    }, [uid]);
    return useMemo(() => HYTTER.filter((h) => has[h.id]).map((h) => h.id), [has]);
}

export function useIsHytteAdmin(id?: HytteId) {
    const admins = useAdminHytter();
    return !!id && admins.includes(id);
}

/** Of these Sanity ids, the ones that no longer exist (a booking deleted in the studio or in the app). */
export async function fetchMissingBookings(ids: string[]): Promise<Set<string>> {
    if (!ids.length) return new Set();
    const found = await sanityLive.fetch<string[]>(groq`*[_id in $ids]._id`, { ids });
    return new Set(ids.filter((i) => !(found ?? []).includes(i)));
}

/** The signed-in user's own requests (any status), newest first. */
export function useMyBookings() {
    const { user } = useAuth();
    const uid = user?.uid;
    const [items, setItems] = useState<BookingRequest[]>([]);
    useEffect(() => {
        if (!uid) { setItems([]); return; }
        return onSnapshot(
            query(collection(db, "bookingRequests"), where("submittedBy", "==", uid)),
            (snap) => setItems(snap.docs.map(fromDoc).sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))),
            () => setItems([]),
        );
    }, [uid]);
    return items;
}

/** Merges one live query per place (a role only covers its own place, so each query names it). */
function useBookingQuery(hytter: HytteId[], build: (h: HytteId) => ReturnType<typeof query>, order: (a: BookingRequest, b: BookingRequest) => number) {
    const key = hytter.join(",");
    const [items, setItems] = useState<BookingRequest[] | null>(null);
    useEffect(() => {
        if (!hytter.length) { setItems(null); return; }
        const per: Record<string, BookingRequest[]> = {};
        let got = 0;
        const offs = hytter.map((h) => onSnapshot(
            build(h),
            (snap) => {
                if (!(h in per)) got += 1;
                per[h] = snap.docs.map(fromDoc);
                if (got === hytter.length) setItems(Object.values(per).flat().sort(order));
            },
            () => { if (!(h in per)) got += 1; per[h] = []; if (got === hytter.length) setItems(Object.values(per).flat().sort(order)); },
        ));
        return () => offs.forEach((off) => off());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    return items;
}

const byOldest = (a: BookingRequest, b: BookingRequest) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0);
const byReviewed = (a: BookingRequest, b: BookingRequest) => (b.reviewedAt?.getTime() ?? 0) - (a.reviewedAt?.getTime() ?? 0);

/** Requests waiting for a yes for the given places, oldest first. */
export const usePendingBookings = (hytter: HytteId[]) =>
    useBookingQuery(hytter, (h) => query(collection(db, "bookingRequests"), where("hytte", "==", h), where("status", "==", "pending")), byOldest);

/** Handled requests for the given places, newest first. */
export const useHandledBookings = (hytter: HytteId[]) =>
    useBookingQuery(hytter, (h) => query(collection(db, "bookingRequests"), where("hytte", "==", h), where("status", "in", ["approved", "rejected", "cancelled"])), byReviewed);

export const updatePrices = (hytte: HytteId, prices: { label: string; value: string }[], note: string) => callFunction<{ status: string }>("updateBookingPrices", { hytte, prices, note });

export const reviewBooking = (id: string, action: "approve" | "reject") => callFunction<{ status: string }>("reviewBookingRequest", { id, action });

export const rangeLabel = (a: string, b: string) => (a === b ? dayjs(a).format("D. MMM YYYY") : `${dayjs(a).format("D. MMM")} – ${dayjs(b).format("D. MMM YYYY")}`);

export type PriceEstimate = { total: string; detail: string; other?: string };

const kr = (n: number) => `${n.toLocaleString("nb-NO").replace(/ /g, " ")} kr`;
const amount = (v: string) => { const m = v.match(/\d[\d\s ]*/); return m ? parseInt(m[0].replace(/\D/g, ""), 10) : NaN; };

/**
 * A guess at the price for the chosen days, from the price rows shown above the calendar. The rows are free text, so
 * each cabin is read by the labels it uses; if they do not fit, there is no estimate (the owner sets the final price).
 */
export function estimatePrice(hytte: HytteId, prices: PriceRow[], start: string, end: string, member: boolean): PriceEstimate | null {
    const days = dayjs(end).diff(dayjs(start), "day") + 1; // both ends are booked days
    const isMember = (l: string) => /adresse på meløya/i.test(l) || (/(^|[^a-zæøå])medlem/i.test(l) && !/ikke\s+medlem/i.test(l));
    const find = (re: RegExp, wantMember?: boolean) => prices.find((p) => re.test(p.label) && (wantMember === undefined || isMember(p.label) === wantMember) && !isNaN(amount(p.value)));

    if (hytte === "fjellheim") {
        const nights = Math.max(1, days - 1);
        const mine = find(/./, member), other = find(/./, !member);
        if (!mine) return null;
        const total = amount(mine.value) * nights;
        const o = other ? amount(other.value) * nights : null;
        return { total: kr(total), detail: `${nights} døgn × ${kr(amount(mine.value))}`, other: o !== null && o !== total ? `${other!.label}: ${kr(o)}` : undefined };
    }
    if (hytte === "urd") {
        const kind = days === 1 ? /^dag/i : days <= 3 ? /^helg/i : null;
        if (!kind) return null;
        const mine = find(kind, member), other = find(kind, !member);
        if (!mine) return null;
        const total = amount(mine.value);
        return { total: kr(total), detail: mine.label, other: other && amount(other.value) !== total ? `${other.label}: ${kr(amount(other.value))}` : undefined };
    }
    if (hytte === "samfunnssalen") {
        if (days > 1) {
            const many = prices.find((p) => /flere dager/i.test(p.label) && !isNaN(amount(p.value)));
            return many ? { total: kr(amount(many.value)), detail: many.label } : null;
        }
        const full = prices.find((p) => /kjøkken/i.test(p.label) && !/flere dager/i.test(p.label) && !isNaN(amount(p.value)));
        const hall = prices.find((p) => /bare salen/i.test(p.label) && !isNaN(amount(p.value)));
        if (!full) return null;
        return { total: kr(amount(full.value)), detail: full.label, other: hall ? `${hall.label}: ${kr(amount(hall.value))}` : undefined };
    }
    return null;
}
