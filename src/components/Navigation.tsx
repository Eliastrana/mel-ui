import { motion } from "framer-motion";
import { useId, useState } from "react";
import { cn, focusRing } from "../utils/cn";
import { useLink } from "../utils/link";
import { Icon } from "./Icon";

export type NavItem = { href: string; label: string };

/** The frosted pill at the top of meloya.no. The highlight follows the pointer and rests on the current page. */
export function NavPill({ items, current, label = "Hovedmeny" }: { items: NavItem[]; current: string; label?: string }) {
  const Link = useLink();
  const id = useId();
  const [hover, setHover] = useState<string | null>(null);
  const at = hover ?? current;
  return (
    <nav aria-label={label} className="inline-flex max-w-full rounded-full bg-white/30 p-1 shadow-float backdrop-blur-lg dark:bg-mel-surface dark:ring-1 dark:ring-white/10">
      <ul className="flex overflow-x-auto [scrollbar-width:none]" onMouseLeave={() => setHover(null)}>
        {items.map((i) => (
          <li key={i.href} onMouseEnter={() => setHover(i.href)} className="relative">
            {at === i.href ? <motion.span layoutId={id} transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} className="absolute inset-0 rounded-full bg-white/70 dark:bg-mel-inset" /> : null}
            <Link href={i.href} aria-current={current === i.href ? "page" : undefined} onFocus={() => setHover(i.href)} onBlur={() => setHover(null)} className={cn("relative block whitespace-nowrap rounded-full px-4 py-2 text-base", focusRing, current === i.href ? "font-semibold" : "opacity-80")}>
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Tabs that are pages of their own, as in the admin. The current one is filled. */
export function TabNav({ items, current, label = "Faner" }: { items: NavItem[]; current: string; label?: string }) {
  const Link = useLink();
  return (
    <nav aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-mel-inset p-1 [scrollbar-width:none]">
      {items.map((i) => {
        const on = current === i.href;
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={cn("whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold transition", focusRing, on ? "bg-mel-accent text-mel-on-accent shadow-sm" : "text-mel-muted hover:text-mel-ink")}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Sun or moon. Controlled: the app decides where the choice is stored. */
export function ThemeToggle({ dark, onChange }: { dark: boolean; onChange: (dark: boolean) => void }) {
  return (
    <button type="button" aria-label={dark ? "Bytt til lyst tema" : "Bytt til mørkt tema"} onClick={() => onChange(!dark)} className={cn("grid h-11 w-11 place-items-center rounded-full bg-white/30 shadow-float backdrop-blur-lg transition active:scale-95 dark:bg-mel-surface dark:ring-1 dark:ring-white/10", focusRing)}>
      <motion.span key={dark ? "moon" : "sun"} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} className="grid place-items-center">
        <Icon name={dark ? "dark_mode" : "light_mode"} className={cn("text-[22px]", dark ? "text-mel-ink" : "text-[#C9650E]")} />
      </motion.span>
    </button>
  );
}
