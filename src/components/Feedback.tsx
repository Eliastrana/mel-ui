import type { ReactNode } from "react";
import { cardSurface, cn } from "../utils/cn";
import { Button } from "./Button";
import { Icon } from "./Icon";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-full bg-mel-line/80 dark:bg-white/10", className)} />;
}

/** A card of grey rows while a list is being fetched. */
export function SkeletonList({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Laster" className={cn(cardSurface, "divide-y divide-mel-line/60 px-5")}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 py-4">
          <Skeleton className="h-11 w-11" />
          <div className="flex-1 space-y-2">
            <Skeleton className={cn("h-3", i % 2 ? "w-32" : "w-44")} />
            <Skeleton className="h-2.5 w-56 max-w-full" />
          </div>
          <Skeleton className="hidden h-5 w-24 sm:block" />
        </div>
      ))}
    </div>
  );
}

export function ErrorNote({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-mel-danger-soft px-5 py-4 text-sm text-mel-danger">
      <span>Noe gikk galt: {message}</span>
      {retry ? (
        <Button variant="soft" size="sm" icon="refresh" onClick={retry}>
          Prøv igjen
        </Button>
      ) : null}
    </div>
  );
}

/** When there is nothing to show yet, and what to do about it. */
export function EmptyState({ icon = "inbox", title, about, action }: { icon?: string; title: string; about?: ReactNode; action?: ReactNode }) {
  return (
    <div className={cn(cardSurface, "flex flex-col items-center px-6 py-12 text-center")}>
      <span className="grid h-16 w-16 place-items-center rounded-full bg-mel-soft text-mel-on-soft">
        <Icon name={icon} className="text-3xl" />
      </span>
      <h3 className="mt-4 font-display text-2xl font-bold">{title}</h3>
      {about ? <div className="mt-1 max-w-sm text-sm text-mel-muted">{about}</div> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
