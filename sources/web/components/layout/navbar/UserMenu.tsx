"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import Link from "next/link";

export default function UserMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const displayName = user?.displayName ?? "Ukjent bruker";
  const initials = useMemo(() => {
    if (!displayName) return "U";
    const parts = displayName.trim().split(/\s+/);
    return (parts[0]?.[0] ?? "U") + (parts[1]?.[0] ?? "");
  }, [displayName]);
  const avatar = user?.photoURL ?? "";

  // Close if clicking outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  // Ikke innlogget → glassmorphism-knapp
  if (!user) {
    return (
        <Link
            href="/login"
            className="nav-glass px-4 text-sm font-medium leading-none whitespace-nowrap text-gray-900 dark:text-gray-100"
        >
          Logg inn
        </Link>
    );
  }

  return (
    <div className="relative flex items-center" ref={dropdownRef}>
      {/* Avatar / trigger – glassmorphism pill */}
      <button
        onClick={() => setOpen((p) => !p)}
        aria-label="Åpne brukermeny"
        className="nav-glass w-11 overflow-hidden flex-shrink-0"
      >
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt={displayName}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="w-full h-full flex items-center justify-center text-xs font-semibold text-gray-900 dark:text-gray-100">
            {initials.toUpperCase()}
          </span>
        )}
      </button>

      {/* Dropdown – glassmorphism panel */}
      {open && (
        <div
          className="
                        absolute right-0 mt-60 w-64 z-50
                        rounded-2xl
                        bg-white/25 dark:bg-[#0f2f2d]/90
                        backdrop-blur-xl
                        border border-white/40 dark:border-white/10
                        shadow-2xl
                        p-4
                    "
        >
          <div className="mb-3">
            <div className="font-semibold text-gray-900 dark:text-gray-100">
              {displayName}
            </div>
            {user.email && (
              <div className="text-sm text-gray-700 dark:text-gray-400 truncate">
                {user.email}
              </div>
            )}
          </div>

          {/* Min side – glassmorphism knapp i lys modus */}
          <Link
            href="/user"
            onClick={() => setOpen(false)}
            className="
                            block w-full rounded-full px-4 py-2 mb-2 text-sm font-medium text-center
                            text-gray-900 dark:text-gray-100
                            bg-white/40 dark:bg-white/10
                            backdrop-blur-lg
                            border border-white/60 dark:border-white/20
                            hover:bg-white/60 dark:hover:bg-white/20
                            transition-colors
                        "
          >
            Min side
          </Link>

          {/* Logg ut – også glassy, men litt mer “danger” med rød tekst */}
          <button
            onClick={async () => {
              await signOut();
              setOpen(false);
            }}
            className="
                            w-full rounded-full px-4 py-2 text-sm font-medium
                            bg-white/30 dark:bg-white/5
                            backdrop-blur-lg
                            border border-white/60 dark:border-white/20
                            text-red-600 dark:text-red-400
                            hover:bg-white/50 dark:hover:bg-white/10
                            transition-colors
                        "
          >
            Logg ut
          </button>
        </div>
      )}
    </div>
  );
}
