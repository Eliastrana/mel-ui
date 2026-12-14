import { cardSurface, cn } from "../utils/cn";
import { Button } from "./Button";
import { Icon } from "./Icon";

type Props = {
  /** What the person already holds, e.g. "2 × Voksen". Empty when they have no ticket. */
  owned?: string;
  soldOut?: boolean;
  onBuy: () => void;
  onShow?: () => void;
};

/** Ticket sales on an event page. */
export function TicketCard({ owned, soldOut, onBuy, onShow }: Props) {
  if (owned) {
    return (
      <div className="space-y-3.5 rounded-2xl bg-mel-soft p-[18px]">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-mel-accent text-mel-on-accent">
            <Icon name="check" className="text-[20px]" />
          </span>
          <div>
            <h3 className="font-display text-2xl font-bold">Du har billett</h3>
            <div className="text-sm">{owned}</div>
          </div>
        </div>
        <Button size="lg" block onClick={onShow}>
          Vis billett
        </Button>
        <div className="border-t border-mel-accent/30 pt-3 text-base font-bold">Trenger du flere billetter?</div>
        <Button size="lg" block variant="soft" disabled={soldOut} onClick={onBuy} className="!bg-mel-surface/70">
          {soldOut ? "Utsolgt" : "Kjøp flere billetter"}
        </Button>
      </div>
    );
  }
  return (
    <div className={cn(cardSurface, "space-y-4 p-5")}>
      <h3 className="font-display text-[28px] font-bold leading-tight">Dette arrangementet krever billett</h3>
      <Button size="lg" block disabled={soldOut} onClick={onBuy}>
        {soldOut ? "Utsolgt" : "Kjøp billetter"}
      </Button>
    </div>
  );
}
