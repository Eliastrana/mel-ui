import type { InputHTMLAttributes } from "react";
import { cn } from "../utils/cn";
import { Icon } from "./Icon";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & { value: string; onChange: (value: string) => void; placeholder: string };

export function SearchInput({ value, onChange, placeholder, className, ...rest }: Props) {
  return (
    <label className={cn("flex h-11 items-center gap-2 rounded-full bg-mel-surface pl-4 pr-2 ring-1 ring-mel-line transition focus-within:ring-2 focus-within:ring-mel-accent", className)}>
      <Icon name="search" className="text-[20px] text-mel-muted" />
      <input {...rest} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-mel-muted/80 [&::-webkit-search-cancel-button]:hidden" />
      {value ? (
        <button type="button" aria-label="Tøm søket" onClick={() => onChange("")} className="grid h-7 w-7 place-items-center rounded-full text-mel-muted hover:bg-mel-inset">
          <Icon name="close" className="text-[18px]" />
        </button>
      ) : null}
    </label>
  );
}
