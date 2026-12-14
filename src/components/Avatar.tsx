import { cardSurface, cn } from "../utils/cn";

const sizes = { sm: "h-8 w-8 text-sm", md: "h-11 w-11 text-lg", lg: "h-16 w-16 text-2xl" };

/** A photo, or the first letter of the name in Redaction. */
export function Avatar({ name, src, size = "md" }: { name: string; src?: string | null; size?: keyof typeof sizes }) {
  if (src) return <img src={src} alt="" referrerPolicy="no-referrer" className={cn("shrink-0 rounded-full object-cover", sizes[size])} />;
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full bg-mel-soft font-display font-bold text-mel-on-soft", sizes[size])}>
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/** Who is signed in: photo and name in a pill. */
export function UserPill({ name, src, caption = "Logget inn som" }: { name: string; src?: string | null; caption?: string }) {
  return (
    <div className={cn(cardSurface, "inline-flex items-center gap-3 !rounded-full py-1.5 pl-1.5 pr-5")}>
      <Avatar name={name} src={src} />
      <span className="leading-tight">
        <span className="block text-xs text-mel-muted">{caption}</span>
        <span className="block text-sm font-semibold">{name}</span>
      </span>
    </div>
  );
}
