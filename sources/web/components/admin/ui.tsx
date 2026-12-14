"use client";

/** The building blocks of the admin pages: the app's cards, rows, switches and pills in the website's colours. */
import { motion } from "framer-motion";
import Link from "next/link";
import { useId, type ReactNode } from "react";

export const CARD = "rounded-3xl bg-white shadow-sm ring-1 ring-neutral-200/70 dark:bg-[#0f2f2d] dark:ring-white/5";
const MUTED = "text-neutral-600 dark:text-neutral-400";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e6b63] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";

export function Icon({ name, className = "" }: { name: string; className?: string }) {
  return <span aria-hidden className={`material-symbols-outlined select-none leading-none ${className}`}>{name}</span>;
}

export function PageHeader({ title, about, action }: { title: string; about?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        {about ? <p className={`mt-2 text-sm !text-neutral-600 dark:!text-neutral-400`}>{about}</p> : null}
      </div>
      {action}
    </header>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { icon?: string; variant?: "primary" | "soft"; busy?: boolean };

export function Button({ icon, variant = "primary", busy, children, className = "", ...rest }: ButtonProps) {
  const look = variant === "primary"
    ? "bg-[#0e6b63] text-white shadow-sm hover:bg-[#0c5a54]"
    : "bg-[#d9ece4] text-[#0b4a45] hover:bg-[#c9e4d9] dark:bg-[#153a37] dark:text-[#b5d9cd] dark:hover:bg-[#1c4844]";
  return (
    <button type="button" {...rest} disabled={busy || rest.disabled} className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition active:scale-95 disabled:opacity-60 ${FOCUS} ${look} ${className}`}>
      {icon ? <Icon name={icon} className={`text-[20px] ${busy ? "animate-spin" : ""}`} /> : null}
      {children}
    </button>
  );
}

/** A link that looks like a soft button. */
export function LinkButton({ href, icon, children }: { href: string; icon?: string; children: ReactNode }) {
  return (
    <Link href={href} className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition active:scale-95 ${FOCUS} bg-[#d9ece4] text-[#0b4a45] hover:bg-[#c9e4d9] dark:bg-[#153a37] dark:text-[#b5d9cd] dark:hover:bg-[#1c4844]`}>
      {icon ? <Icon name={icon} className="text-[20px]" /> : null}
      {children}
    </Link>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <span role="status" aria-label="Laster" className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} />;
}

/** The switch from the app. While `busy` it shows a spinner in the knob. */
export function Switch({ checked, onChange, label, disabled, busy }: { checked: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean; busy?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled || busy} onClick={() => onChange(!checked)} className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 ${FOCUS} ${checked ? "bg-[#0e6b63] dark:bg-[#228074]" : "bg-neutral-200 dark:bg-neutral-700"}`}>
      <span className={`absolute left-0.5 top-0.5 grid h-[27px] w-[27px] place-items-center rounded-full bg-white text-[#0e6b63] shadow-md transition-transform duration-200 ${checked ? "translate-x-5" : ""}`}>
        {busy ? <Spinner className="h-3.5 w-3.5" /> : null}
      </span>
    </button>
  );
}

/** A titled card of rows divided by hairlines, like the forms in the app. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mt-4 first:mt-0">
      {title ? <p className={`mb-1.5 px-4 text-xs font-semibold !text-neutral-600 dark:!text-neutral-400`}>{title}</p> : null}
      <div className="divide-y divide-neutral-200 rounded-3xl bg-neutral-50 px-4 dark:divide-white/10 dark:bg-[#153a37]/60">{children}</div>
    </section>
  );
}

export function SwitchRow({ label, about, indent, ...rest }: { label: string; about?: string; indent?: boolean; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean; busy?: boolean }) {
  return (
    <div className={`flex min-h-[56px] items-center justify-between gap-4 py-2.5 ${indent ? "pl-4" : ""}`}>
      <div className="min-w-0">
        <p className="text-base">{label}</p>
        {about ? <p className={`text-xs !text-neutral-600 dark:!text-neutral-400`}>{about}</p> : null}
      </div>
      <Switch label={label} {...rest} />
    </div>
  );
}

/** Pills where one is on; the highlight slides to it. Scrolls sideways on a narrow screen. */
export function Segmented({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string; count?: number }[]; label: string }) {
  const id = useId();
  return (
    <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
      <div role="group" aria-label={label} className="inline-flex gap-1 rounded-full bg-neutral-200/60 p-1 dark:bg-white/5">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(o.value)} className={`relative whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${on ? "text-[#0e6b63] dark:text-white" : `${MUTED} hover:text-neutral-900 dark:hover:text-white`}`}>
              {on ? <motion.span layoutId={id} transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-[#228074]" /> : null}
              <span className="relative">{o.label}{o.count === undefined ? null : <span className="ml-1.5 font-normal opacity-60">{o.count}</span>}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, autoFocus, className = "" }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean; className?: string }) {
  return (
    <label className={`flex h-11 items-center gap-2 rounded-full bg-white px-4 ring-1 ring-neutral-200 transition focus-within:ring-2 focus-within:ring-[#0e6b63] dark:bg-[#0f2f2d] dark:ring-white/10 ${className}`}>
      <Icon name="search" className={`text-[20px] ${MUTED}`} />
      <input autoFocus={autoFocus} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
    </label>
  );
}

export function Avatar({ name }: { name: string }) {
  return <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#d9ece4] font-display text-lg font-bold text-[#0b4a45] dark:bg-[#153a37] dark:text-[#b5d9cd]">{name.trim().charAt(0).toUpperCase() || "?"}</span>;
}

export function Badge({ children, tone = "green" }: { children: ReactNode; tone?: "green" | "solid" | "grey" | "red" }) {
  const look = {
    green: "bg-[#d9ece4] text-[#0b4a45] dark:bg-[#1c4844] dark:text-[#b5d9cd]",
    solid: "bg-[#0e6b63] text-white",
    grey: "bg-neutral-100 text-neutral-600 dark:bg-white/10 dark:text-neutral-300",
    red: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  }[tone];
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-semibold ${look}`}>{children}</span>;
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className={`${CARD} px-5 py-4`}>
      <div className="font-display text-3xl font-bold text-[#0e6b63] dark:text-[#86bfb0]">{value}</div>
      <div className={`mt-0.5 text-xs ${MUTED}`}>{label}</div>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-full bg-neutral-200/80 dark:bg-white/10 ${className}`} />;
}

/** A card of grey rows while a list is being fetched. */
export function SkeletonList({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Laster" className={`${CARD} divide-y divide-neutral-100 px-5 dark:divide-white/5`}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 py-4">
          <Skeleton className="h-11 w-11" />
          <div className="flex-1 space-y-2">
            <Skeleton className={`h-3 ${i % 2 ? "w-32" : "w-44"}`} />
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
    <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-red-50 px-5 py-4 text-sm text-red-800 dark:bg-red-900/30 dark:text-red-200">
      <span>Noe gikk galt: {message}</span>
      {retry ? <Button variant="soft" icon="refresh" onClick={retry}>Prøv igjen</Button> : null}
    </div>
  );
}
