import type { ReactNode } from "react";
import { cardSurface, cn } from "../utils/cn";

/** One number and what it counts. */
export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className={cn(cardSurface, "px-5 py-4")}>
      <div className="font-display text-3xl font-bold text-mel-accent">{value}</div>
      <div className="mt-0.5 text-xs text-mel-muted">{label}</div>
    </div>
  );
}
