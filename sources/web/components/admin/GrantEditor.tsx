"use client";

import { useState } from "react";
import AnimatedModal from "@/components/ui/AnimatedModal";
import { Badge, Button, Group, SwitchRow } from "@/components/admin/ui";
import { adminSetGrant, type AdminGrantEvent, type AdminPerson, type Grant } from "@/lib/adminApi";

const BOOKING: { grant: Grant; label: string }[] = [
  { grant: "fjellheim_admin", label: "Booking Fjellheimen" },
  { grant: "urd_admin", label: "Booking Urd" },
  { grant: "samfunnssalen_admin", label: "Booking Samfunnssalen" },
];
const REPORTS = [
  { key: "users", label: "Rapport: Brukere" },
  { key: "tickets", label: "Rapport: Billetter" },
];

type Change = { grant: Grant; on: boolean; eventId?: string; reports?: string[] };
type Props = { open: boolean; person: AdminPerson; events: AdminGrantEvent[]; onSaved: () => Promise<void>; onClose: () => void };

/** Everything one person can be given. Each switch is saved at once, then the list is fetched again. */
export default function GrantEditor({ open, person, events, onSaved, onClose }: Props) {
  // The switch being saved, already shown in its new position.
  const [saving, setSaving] = useState<{ id: string; on: boolean } | null>(null);
  const [error, setError] = useState("");

  async function save(id: string, on: boolean, change: Change) {
    setSaving({ id, on });
    setError("");
    try {
      await adminSetGrant({ uid: person.uid, ...change });
      await onSaved();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(null);
    }
  }

  const row = (id: string, actual: boolean, change: (on: boolean) => Change) => ({
    checked: saving?.id === id ? saving.on : actual,
    busy: saving?.id === id,
    disabled: !!saving,
    onChange: (on: boolean) => void save(id, on, change(on)),
  });

  const reports = person.admin ? (person.admin.reports ?? REPORTS.map((r) => r.key)) : [];
  // Events the person can already scan but that are no longer selling tickets are listed too, so they can be removed.
  const scannable: { id: string; title: string; date?: string | null }[] = [...events, ...person.scans.filter((s) => !events.some((e) => e.id === s.id))];

  return (
    <AnimatedModal isOpen={open} onClose={onClose} title={person.name} description={person.email || person.uid} maxWidthClassName="max-w-lg" zIndexClassName="z-[10000]" disableCloseWhile={!!saving}>
      {person.superAdmin ? (
        <p className="mb-4 flex items-center gap-2 text-sm"><Badge tone="solid">Superadmin</Badge> Kan se og endre tillatelser. Kan ikke endres her.</p>
      ) : null}
      {error ? <p role="alert" className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm !text-red-800 dark:bg-red-900/30 dark:!text-red-200">Kunne ikke lagre: {error}</p> : null}

      <Group title="Administrator">
        <SwitchRow label="Administrator" about="Godkjenner arrangementer og nyheter, har adminsidene og kan skanne alle billetter." {...row("admin", !!person.admin, (on) => ({ grant: "admin", on, reports: on ? [] : undefined }))} />
        {person.admin
          ? REPORTS.map((r) => (
              <SwitchRow key={r.key} indent label={r.label} {...row(r.key, reports.includes(r.key), (on) => ({ grant: "admin", on: true, reports: on ? [...reports, r.key] : reports.filter((k) => k !== r.key) }))} />
            ))
          : null}
      </Group>

      <Group title="Booking og redigering">
        {BOOKING.map((b) => (
          <SwitchRow key={b.grant} label={b.label} {...row(b.grant, person.roles.includes(b.grant), (on) => ({ grant: b.grant, on }))} />
        ))}
        <SwitchRow label="Meløydagan" about="Redigerer innholdet for Meløydagan." {...row("meloydagan", person.meloydagan, (on) => ({ grant: "meloydagan", on }))} />
      </Group>

      <Group title="Billettskanner">
        {scannable.length === 0 ? <p className="py-4 text-sm">Ingen arrangementer med billetter.</p> : null}
        {scannable.map((e) => (
          <SwitchRow
            key={e.id}
            label={e.title}
            about={e.date ? new Date(e.date).toLocaleDateString("nb-NO", { day: "numeric", month: "long", year: "numeric" }) : undefined}
            {...row(`scan-${e.id}`, person.scans.some((s) => s.id === e.id), (on) => ({ grant: "scanner", on, eventId: e.id }))}
          />
        ))}
      </Group>

      <Button className="mt-5 w-full justify-center" onClick={onClose} disabled={!!saving}>Ferdig</Button>
    </AnimatedModal>
  );
}
