import { cn, focusRing } from "../utils/cn";
import { Spinner } from "./Spinner";

type Props = {
  checked: boolean;
  onChange: (on: boolean) => void;
  label: string;
  disabled?: boolean;
  /** While the change is being saved: a spinner in the knob. */
  busy?: boolean;
};

/** The app's switch. */
export function Switch({ checked, onChange, label, disabled, busy }: Props) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} aria-busy={busy || undefined} disabled={disabled || busy} onClick={() => onChange(!checked)} className={cn("relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 disabled:opacity-60", focusRing, checked ? "bg-mel-accent" : "bg-stone-200 dark:bg-stone-700")}>
      <span className={cn("absolute left-0.5 top-0.5 grid h-[27px] w-[27px] place-items-center rounded-full bg-white text-sea-600 shadow-md transition-transform duration-200", checked && "translate-x-5")}>
        {busy ? <Spinner className="h-3.5 w-3.5" /> : null}
      </span>
    </button>
  );
}
