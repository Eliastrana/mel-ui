import { cn, focusRing } from "../utils/cn";
import { useLink } from "../utils/link";
import { Icon } from "./Icon";

/** The red Christmas banner that leads into the advent quiz. Same colours in light and dark. */
export function QuizBanner({ title, detail, href }: { title: string; detail: string; href: string }) {
  const Link = useLink();
  return (
    <Link href={href} className={cn("flex items-center gap-4 rounded-3xl bg-gradient-to-br from-[#7E1F27] via-[#B3383A] to-[#D9694C] p-5 text-white transition hover:brightness-110", focusRing)}>
      <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-white text-[#B3383A]">
        <Icon name="redeem" className="text-3xl" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-2xl font-bold">{title}</span>
        <span className="block text-white/85">{detail}</span>
      </span>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-sea-900">
        <Icon name="chevron_right" className="text-2xl" />
      </span>
    </Link>
  );
}

export type AnswerState = "idle" | "right" | "wrong" | "dimmed";

/** One answer in the quiz. Made for the deep green quiz background. */
export function QuizAnswer({ letter, children, state = "idle", onClick }: { letter: string; children: string; state?: AnswerState; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={state !== "idle"} className={cn("flex min-h-16 w-full items-center gap-4 rounded-3xl px-4 py-3 text-left text-lg font-bold transition", focusRing, state === "right" ? "bg-[#2FA36B] text-white" : state === "wrong" ? "bg-[#D9534A] text-white" : "bg-white text-sea-900 enabled:hover:scale-[1.01] enabled:active:scale-[0.99]", state === "dimmed" && "opacity-45")}>
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-extrabold", state === "right" || state === "wrong" ? "bg-white/25" : "bg-sea-900/10")}>
        {state === "right" ? <Icon name="check" className="text-xl" label="Riktig svar" /> : state === "wrong" ? <Icon name="close" className="text-xl" label="Feil svar" /> : letter}
      </span>
      {children}
    </button>
  );
}
