import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebaseClient";

/** The admin pages read their data through Cloud Functions that check `admins/{uid}`; nothing admin-only is read from the browser. */
const fns = () => getFunctions(app, "europe-west1");

export type AdminUser = {
  uid: string; name: string; email: string; platform: string; providers: string; created: string | null; last: string | null; returned: boolean;
  hasDoc: boolean; push: boolean; ios: number; other: number; pushAt: string | null; commute: boolean; prefs: string; events: number;
  birthday: boolean; photo: boolean; moji: boolean; verified: boolean; disabled: boolean;
};

export type TicketItem = { type: string; qty: number; price: number };
export type AdminTicket = { id: string; holder: string; email: string; items: TicketItem[]; count: number; price: number; status: "valid" | "used" | "cancelled"; boughtAt: string | null; usedAt: string | null; scannedBy: string | null };
export type AdminOccurrence = { occurrenceId: string; date: string; startsAt: string; tickets: AdminTicket[]; people: number; entered: number; revenue: number };
export type AdminEvent = { id: string; title: string; date: string | null; location: string; capacity: number | null; types: { name: string; price: number }[]; gone: boolean; scanners: string[]; occurrences: AdminOccurrence[]; people: number; entered: number; revenue: number };

export const adminAccess = () => httpsCallable<unknown, { admin: boolean; superAdmin?: boolean }>(fns(), "adminAccess")({}).then((r) => r.data);
export async function adminUsers() {
  type Page = { at: string; rows: AdminUser[]; cursor?: string | null };
  const page = httpsCallable<{ cursor?: string }, Page>(fns(), "adminUsers", { timeout: 120_000 });
  let result = (await page({})).data;
  const at = result.at;
  const rows = [...result.rows];
  while (result.cursor) {
    result = (await page({ cursor: result.cursor })).data;
    rows.push(...result.rows);
  }
  return { at, rows };
}
export const adminTickets = () => httpsCallable<unknown, { at: string; events: AdminEvent[] }>(fns(), "adminTickets", { timeout: 120_000 })({}).then((r) => r.data);

export type AdminAccount = { uid: string; name: string; email: string };
export type AdminPerson = AdminAccount & { superAdmin: boolean; admin: { reports: string[] | null } | null; roles: string[]; meloydagan: boolean; scans: { id: string; title: string }[] };
export type AdminGrantEvent = { id: string; title: string; date: string | null };
export type AdminPermissionsData = { at: string; people: AdminPerson[]; events: AdminGrantEvent[] };
export type Grant = "admin" | "fjellheim_admin" | "urd_admin" | "samfunnssalen_admin" | "meloydagan" | "scanner";

/** Super admins only; the functions check that. */
export const adminPermissions = () => httpsCallable<unknown, AdminPermissionsData>(fns(), "adminPermissions", { timeout: 120_000 })({}).then((r) => r.data);
export const adminFindPeople = (query: string) => httpsCallable<{ query: string }, { people: AdminAccount[] }>(fns(), "adminFindPeople", { timeout: 120_000 })({ query }).then((r) => r.data.people);
export const adminSetGrant = (change: { uid: string; grant: Grant; on: boolean; eventId?: string; reports?: string[] }) => httpsCallable(fns(), "adminSetGrant")(change).then(() => undefined);

export type UsageDay = { day: string; ferga: number; selive: number };
export type Usage = { at: string; today: string; days: UsageDay[] };
export const adminUsage = () => httpsCallable<unknown, Usage>(fns(), "adminUsage", { timeout: 120_000 })({}).then((r) => r.data);
