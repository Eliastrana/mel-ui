"use client";

import { useEffect, useState } from "react";
import AnimatedModal from "@/components/ui/AnimatedModal";
import { Avatar, Icon, SearchInput, SkeletonList } from "@/components/admin/ui";
import { adminFindPeople, type AdminAccount } from "@/lib/adminApi";

/** Find any account, also one without permissions yet. Searches as you type. */
export default function AddPersonModal({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (account: AdminAccount) => void }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ for: string; people: AdminAccount[]; error?: string } | null>(null);
  const needle = query.trim();

  useEffect(() => {
    if (!open || needle.length < 2) return;
    let live = true;
    // Waits for a pause in the typing: every search reads through all the accounts.
    const wait = setTimeout(() => {
      adminFindPeople(needle)
        .then((people) => live && setResult({ for: needle, people }))
        .catch((e: unknown) => live && setResult({ for: needle, people: [], error: e instanceof Error ? e.message : String(e) }));
    }, 450);
    return () => { live = false; clearTimeout(wait); };
  }, [open, needle]);

  const current = result?.for === needle ? result : null;

  return (
    <AnimatedModal isOpen={open} onClose={onClose} title="Gi tilgang" description="Søk opp personen du vil gi en tillatelse." maxWidthClassName="max-w-lg" zIndexClassName="z-[10000]">
      <SearchInput autoFocus value={query} onChange={setQuery} placeholder="Navn eller e-post" />
      <div className="mt-3 min-h-[260px]">
        {needle.length < 2 ? <p className="py-8 text-center text-sm">Skriv minst to tegn.</p> : null}
        {needle.length >= 2 && !current ? <SkeletonList rows={3} /> : null}
        {needle.length >= 2 && current?.error ? <p role="alert" className="py-8 text-center text-sm !text-red-600">Noe gikk galt: {current.error}</p> : null}
        {needle.length >= 2 && current && !current.error && current.people.length === 0 ? (
          <p className="py-8 text-center text-sm">Ingen treff. Personen må ha logget inn i appen eller på nettsiden minst én gang.</p>
        ) : null}
        {needle.length >= 2 && current ? (
          <ul>
            {current.people.map((a) => (
              <li key={a.uid}>
                <button type="button" onClick={() => onPick(a)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-neutral-100 dark:hover:bg-[#153a37]">
                  <Avatar name={a.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{a.name}</span>
                    <span className="block truncate text-xs text-neutral-600 dark:text-neutral-400">{a.email || a.uid}</span>
                  </span>
                  <Icon name="chevron_right" className="text-neutral-400" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </AnimatedModal>
  );
}
