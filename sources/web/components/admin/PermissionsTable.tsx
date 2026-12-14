"use client";

import { useState } from "react";
import { Badge, CARD, SearchInput } from "@/components/admin/ui";
import type { AdminPerson } from "@/lib/adminApi";

const ROLE_NAMES: Record<string, string> = {
  fjellheim_admin: "Booking Fjellheimen",
  urd_admin: "Booking Urd",
  samfunnssalen_admin: "Booking Samfunnssalen",
};
const REPORT_NAMES: Record<string, string> = { users: "brukere", tickets: "billetter" };

type Permission = {
  key: string;
  label: string;
  about: string;
  /** What to write in the person's cell, or null when they do not have it. */
  value: (person: AdminPerson) => string | null;
};

const adminDetail = ({ admin }: AdminPerson) => {
  if (!admin) return null;
  if (!admin.reports) return "Alle rapporter";
  return admin.reports.length ? `Rapporter: ${admin.reports.map((r) => REPORT_NAMES[r] ?? r).join(", ")}` : "Ingen rapporter";
};

function permissions(people: AdminPerson[]): Permission[] {
  // A role added later in the database still gets a column, under its own name.
  const roles = [...new Set([...Object.keys(ROLE_NAMES), ...people.flatMap((p) => p.roles)])];
  return [
    { key: "admin", label: "Administrator", about: "Godkjenner arrangementer og nyheter, og har adminsidene.", value: adminDetail },
    ...roles.map((role) => ({
      key: role,
      label: ROLE_NAMES[role] ?? role,
      about: role in ROLE_NAMES ? "Godkjenner og avviser bookingforespørsler." : "Rolle i databasen.",
      value: (p: AdminPerson) => (p.roles.includes(role) ? "Ja" : null),
    })),
    { key: "meloydagan", label: "Meløydagan", about: "Redigerer innholdet for Meløydagan.", value: (p) => (p.meloydagan ? "Ja" : null) },
    {
      key: "scanner",
      label: "Billettskanner",
      about: "Skanner billetter. Administratorer kan skanne alle arrangementer.",
      value: (p) => (p.admin ? "Alle arrangementer" : p.scans.length ? p.scans.map((s) => s.title).join(", ") : null),
    },
  ];
}

export default function PermissionsTable({ people, onPick }: { people: AdminPerson[]; onPick: (person: AdminPerson) => void }) {
  const [only, setOnly] = useState("");
  const [query, setQuery] = useState("");
  const columns = permissions(people);
  const chosen = columns.find((c) => c.key === only);
  const needle = query.trim().toLowerCase();
  const shown = people.filter((p) => (!chosen || chosen.value(p)) && (!needle || `${p.name} ${p.email}`.toLowerCase().includes(needle)));

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {columns.map((c) => {
          const on = only === c.key;
          return (
            <button key={c.key} type="button" aria-pressed={on} title={c.about} onClick={() => setOnly(on ? "" : c.key)} className={`rounded-3xl px-5 py-4 text-left transition active:scale-95 ${on ? "bg-[#0e6b63] text-white shadow-sm" : `${CARD} hover:ring-[#0e6b63]/50`}`}>
              <span className={`block font-display text-3xl font-bold ${on ? "" : "text-[#0e6b63] dark:text-[#86bfb0]"}`}>{people.filter((p) => c.value(p)).length}</span>
              <span className={`block text-xs ${on ? "text-white/80" : "text-neutral-600 dark:text-neutral-400"}`}>{c.label}</span>
            </button>
          );
        })}
      </div>

      <SearchInput value={query} onChange={setQuery} placeholder="Søk navn eller e-post" className="mb-3 w-full sm:w-72" />

      <div className={`${CARD} overflow-auto`}>
        <table className="w-full text-sm">
          <thead>
            <tr>
              {["Person", ...columns.map((c) => c.label)].map((label) => (
                <th key={label} className="whitespace-nowrap border-b border-neutral-100 px-4 py-3 text-left text-xs font-semibold text-neutral-600 dark:border-white/5 dark:text-neutral-400">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              // The whole row opens the dialog; the name is the button for the keyboard.
              <tr key={p.uid} onClick={() => onPick(p)} className="cursor-pointer border-b border-neutral-100 align-top transition last:border-0 hover:bg-neutral-50 dark:border-white/5 dark:hover:bg-white/5">
                <td className="whitespace-nowrap px-4 py-3">
                  <button type="button" className="block font-semibold">{p.name}</button>
                  <span className="block text-xs text-neutral-600 dark:text-neutral-400">{p.email || p.uid}</span>
                  {p.superAdmin ? <span className="mt-1 block"><Badge tone="solid">Superadmin</Badge></span> : null}
                </td>
                {columns.map((c) => {
                  const value = c.value(p);
                  return (
                    <td key={c.key} className="px-4 py-3">
                      {value === null ? <span className="text-neutral-300 dark:text-neutral-700">—</span> : <span className="inline-block rounded-2xl bg-[#d9ece4] px-3 py-0.5 text-xs font-semibold text-[#0b4a45] dark:bg-[#1c4844] dark:text-[#b5d9cd]">{value}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 ? <p className="px-4 py-6 text-sm">Ingen treff.</p> : null}
      </div>

      <dl className="mt-6 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
        {columns.map((c) => (
          <div key={c.key} className="contents">
            <dt className="font-semibold">{c.label}</dt>
            <dd className="text-neutral-600 dark:text-neutral-400">{c.about}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
