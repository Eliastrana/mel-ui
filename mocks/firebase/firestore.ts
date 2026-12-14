/** A small in-memory Firestore over the made-up data. Writes change the copy in the page and nothing else. */
import { firestore } from "../data";

export class Timestamp {
  constructor(private d: Date) {}
  static now() { return new Timestamp(new Date()); }
  static fromDate(d: Date) { return new Timestamp(d); }
  static fromMillis(ms: number) { return new Timestamp(new Date(ms)); }
  toDate() { return this.d; }
  toMillis() { return this.d.getTime(); }
  get seconds() { return Math.floor(this.d.getTime() / 1000); }
}
const wrap = (v: any): any => (v instanceof Date ? new Timestamp(v) : v);
const data = (d: Record<string, any>) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, wrap(v)]));

type Ref = { path: string; id: string; filters: any[]; type: "col" | "doc" };
const mk = (type: Ref["type"], parts: string[], filters: any[] = []): Ref => ({ type, path: parts.join("/"), id: parts[parts.length - 1] ?? "", filters });
const parts = (base: any, more: string[]) => [...(base?.path ? base.path.split("/") : []), ...more.flatMap((s) => String(s).split("/"))].filter(Boolean);

export const getFirestore = () => ({});
export const collection = (base: any, ...more: string[]) => mk("col", parts(base, more));
export const doc = (base: any, ...more: string[]) => mk("doc", parts(base, more.length ? more : [Math.random().toString(36).slice(2, 10)]));
export const where = (field: string, op: string, value: unknown) => ({ kind: "where", field, op, value });
export const orderBy = (field: string, dir = "asc") => ({ kind: "order", field, dir });
export const limit = (n: number) => ({ kind: "limit", n });
export const startAfter = () => ({ kind: "after" });
export const query = (ref: Ref, ...filters: any[]) => ({ ...ref, filters: [...ref.filters, ...filters] });

const table = (path: string) => {
  const name = path.split("/").pop()!;
  const nested = path.includes("/");
  return (firestore[path] ??= nested ? { ...(firestore[name] ?? {}) } : {});
};
const comparable = (v: any) => (v instanceof Date ? v.getTime() : v instanceof Timestamp ? v.toMillis() : v);
const tests: Record<string, (a: any, b: any) => boolean> = {
  "==": (a, b) => a === b, "!=": (a, b) => a !== b, ">": (a, b) => a > b, ">=": (a, b) => a >= b, "<": (a, b) => a < b, "<=": (a, b) => a <= b,
  in: (a, b) => b.includes(a), "array-contains": (a, b) => (a ?? []).includes(b),
};
const docSnap = (path: string) => {
  const all = path.split("/");
  const id = all.pop()!;
  const value = table(all.join("/"))[id];
  return { id, ref: mk("doc", [...all, id]), exists: () => value !== undefined, data: () => (value ? data(value) : undefined), get: (f: string) => wrap(value?.[f]) };
};
const run = (q: Ref) => {
  let docs = Object.entries(table(q.path));
  for (const f of q.filters) {
    if (f.kind === "where") docs = docs.filter(([, d]) => d[f.field] === undefined || (tests[f.op]?.(comparable(d[f.field]), comparable(f.value)) ?? true));
    if (f.kind === "order") docs.sort(([, a], [, b]) => (comparable(a[f.field]) > comparable(b[f.field]) ? 1 : -1) * (f.dir === "desc" ? -1 : 1));
    if (f.kind === "limit") docs = docs.slice(0, f.n);
  }
  const snaps = docs.map(([id]) => docSnap(`${q.path}/${id}`));
  return { docs: snaps, size: snaps.length, empty: !snaps.length, forEach: (fn: any) => snaps.forEach(fn), docChanges: () => snaps.map((d) => ({ type: "added", doc: d })) };
};

const watchers = new Set<() => void>();
const changed = () => watchers.forEach((w) => w());
export const getDoc = async (ref: Ref) => docSnap(ref.path);
export const getDocs = async (q: Ref) => run(q);
export const getCountFromServer = async (q: Ref) => ({ data: () => ({ count: run(q).size }) });
export function onSnapshot(target: Ref, next: any) {
  const cb = typeof next === "function" ? next : next.next;
  const send = () => cb(target.type === "doc" ? docSnap(target.path) : run(target));
  watchers.add(send);
  queueMicrotask(send);
  return () => void watchers.delete(send);
}
const put = (path: string, value: any, merge: boolean) => {
  const all = path.split("/");
  const id = all.pop()!;
  const t = table(all.join("/"));
  t[id] = merge ? { ...t[id], ...value } : value;
  changed();
};
export const setDoc = async (ref: Ref, value: any, options?: { merge?: boolean }) => put(ref.path, value, !!options?.merge);
export const updateDoc = async (ref: Ref, value: any) => put(ref.path, value, true);
export const addDoc = async (col: Ref, value: any) => {
  const ref = doc(col);
  put(ref.path, value, false);
  return ref;
};
export const deleteDoc = async (ref: Ref) => {
  const all = ref.path.split("/");
  const id = all.pop()!;
  delete table(all.join("/"))[id];
  changed();
};
export const serverTimestamp = () => new Date();
export const deleteField = () => undefined;
export const arrayUnion = (...v: unknown[]) => v;
export const arrayRemove = () => [];
export const writeBatch = () => ({ set: setDoc, update: updateDoc, delete: deleteDoc, commit: async () => {} });
export const runTransaction = async (_: unknown, fn: any) => fn({ get: getDoc, set: setDoc, update: updateDoc, delete: deleteDoc });
