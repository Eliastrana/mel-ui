import { action } from "storybook/actions";

const go = (name: string) => (to?: unknown) => action(name)(to);
const router = { push: go("router.push"), replace: go("router.replace"), back: go("router.back"), refresh: go("router.refresh"), prefetch: () => {}, forward: () => {} };
export const useRouter = () => router;
export const usePathname = () => (window as any).__pathname ?? "/";
const params = new URLSearchParams();
export const useSearchParams = () => params;
export const useParams = () => ({ slug: "sak-0", id: "a0", date: "2026-12-20" });
export const redirect = go("redirect");
export const notFound = go("notFound");
