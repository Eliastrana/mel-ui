"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import RequireAuth from "@/components/auth/RequireAuth";
import { useAuth } from "@/components/auth/AuthProvider";
import { Skeleton, SkeletonList } from "@/components/admin/ui";
import { adminAccess } from "@/lib/adminApi";

const TABS = [
  { href: "/admin/billetter", label: "Billetter" },
  { href: "/admin/brukere", label: "Brukere" },
  { href: "/admin/bruk", label: "Bruk" },
  { href: "/admin/tillatelser", label: "Tillatelser", superOnly: true },
];

/** The shape of an admin page while we check the admin list. */
function Checking() {
  return (
    <main className="mx-auto max-w-[1500px] px-4 pb-24 pt-28" aria-busy="true">
      <div className="mb-10 flex justify-between gap-4">
        <Skeleton className="h-11 w-72 max-w-full" />
        <Skeleton className="hidden h-11 w-48 sm:block" />
      </div>
      <Skeleton className="mb-3 h-10 w-56" />
      <Skeleton className="mb-8 h-3 w-80 max-w-full" />
      <SkeletonList />
    </main>
  );
}

/** Who is signed in, top right: photo and name. */
function WhoAmI() {
  const { user } = useAuth();
  if (!user) return null;
  const name = user.displayName || user.email || "Ukjent";
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <div className="flex items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-5 shadow-sm ring-1 ring-neutral-200/70 dark:bg-[#0f2f2d] dark:ring-white/5">
      {user.photoURL ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full object-cover" />
      ) : (
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0e6b63]/15 font-semibold text-[#0e6b63] dark:text-emerald-400">{initial}</span>
      )}
      <span className="leading-tight">
        <span className="block text-xs text-neutral-500">Logget inn som</span>
        <span className="block text-sm font-semibold">{name}</span>
      </span>
    </div>
  );
}

/** Only people on the admin list get past this, and only super admins to the permissions; everyone else sees that they have no access. */
function Gate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [access, setAccess] = useState<{ admin: boolean; superAdmin?: boolean } | null>(null);

  useEffect(() => {
    if (!user) return;
    let live = true;
    adminAccess().then((a) => live && setAccess(a)).catch(() => live && setAccess({ admin: false }));
    return () => { live = false; };
  }, [user]);

  if (access === null) return <Checking />;
  const superAdmin = access.superAdmin === true;
  const needsSuper = TABS.some((t) => t.superOnly && pathname.startsWith(t.href));
  if (needsSuper ? !superAdmin : !access.admin && !superAdmin) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-32">
        <h1 className="text-3xl font-bold">Ingen tilgang</h1>
        <p className="mt-3 text-neutral-500">Denne siden er bare for {needsSuper ? "superadmin" : "administratorer av Meløya-appen"}.</p>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-[1500px] px-4 pb-24 pt-28">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <nav className="flex gap-1 rounded-full bg-neutral-200/60 p-1 dark:bg-white/5">
          {TABS.filter((t) => !t.superOnly || superAdmin).map((t) => {
            const on = pathname === t.href || pathname.startsWith(`${t.href}/`);
            return (
              <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={`rounded-full px-4 py-2 text-sm font-semibold transition sm:px-5 ${on ? "bg-[#0e6b63] text-white shadow-sm" : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"}`}>
                {t.label}
              </Link>
            );
          })}
        </nav>
        <WhoAmI />
      </div>
      {children}
    </main>
  );
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <Gate>{children}</Gate>
    </RequireAuth>
  );
}
