/** Joins class names, skipping the empty ones. */
export const cn = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");

/** The focus ring every control shares. */
export const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mel-accent focus-visible:ring-offset-2 focus-visible:ring-offset-mel-bg";

/** The card surface. */
export const cardSurface = "rounded-3xl bg-mel-surface shadow-card ring-1 ring-mel-line/70 dark:ring-white/5";
