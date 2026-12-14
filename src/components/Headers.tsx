import type { ReactNode } from "react";
import { cn, focusRing } from "../utils/cn";
import { useLink } from "../utils/link";

/** The top of a page: a large Redaction title, a line about it, and the page's action. */
export function PageHeader({ title, about, action }: { title: string; about?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        {about ? <div className="mt-2 text-sm text-mel-muted">{about}</div> : null}
      </div>
      {action}
    </header>
  );
}

/** The heading over a section, with an optional "see all" link. */
export function SectionHeader({ title, action, href }: { title: string; action?: string; href?: string }) {
  const Link = useLink();
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 className="font-display text-2xl font-bold tracking-tight">{title}</h2>
      {action && href ? (
        <Link href={href} className={cn("rounded-full text-sm font-semibold text-mel-accent hover:underline", focusRing)}>
          {action}
        </Link>
      ) : null}
    </div>
  );
}
