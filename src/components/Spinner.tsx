import { cn } from "../utils/cn";

export function Spinner({ className = "h-4 w-4", label = "Laster" }: { className?: string; label?: string }) {
  return <span role="status" aria-label={label} className={cn("inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent", className)} />;
}
