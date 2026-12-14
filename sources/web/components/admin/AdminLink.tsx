"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { adminAccess } from "@/lib/adminApi";

/** A button to the admin pages, shown only to people on the admin list. */
export default function AdminLink() {
  const { user } = useAuth();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (!user) { setOk(false); return; }
    let live = true;
    adminAccess().then((a) => live && setOk(a.admin || a.superAdmin === true)).catch(() => live && setOk(false));
    return () => { live = false; };
  }, [user]);

  if (!ok) return null;
  return (
    <Link
      href="/admin"
      className="mb-8 flex items-center justify-between gap-4 rounded-2xl bg-[#0e6b63] px-5 py-4 text-white transition hover:bg-[#0b5953]"
    >
      <span>
        <span className="block text-base font-semibold">Åpne adminsiden</span>
        <span className="block text-sm text-white/80">Billettsalg, skanninger og brukere</span>
      </span>
      <span aria-hidden className="text-xl">→</span>
    </Link>
  );
}
