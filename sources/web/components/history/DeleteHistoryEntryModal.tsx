// components/history/DeleteHistoryEntryModal.tsx
"use client";

import React from "react";
import ConfirmActionModal from "@/components/ui/ConfirmActionModal";
import type { HistoryEntry } from "@/lib/history";

type DeleteHistoryEntryModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  entry: HistoryEntry | null;
  busy?: boolean;
};

export default function DeleteHistoryEntryModal({
  isOpen,
  onClose,
  onConfirm,
  entry,
  busy = false,
}: DeleteHistoryEntryModalProps) {
  return (
    <ConfirmActionModal
      isOpen={isOpen && !!entry}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Slett historisk innlegg?"
      description={`Er du sikker på at du vil slette «${entry?.tittel ?? ""}»? Denne handlingen kan ikke angres.`}
      confirmText="Slett innlegg"
      loading={busy}
    />
  );
}
