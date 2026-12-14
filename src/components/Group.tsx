import type { ReactNode } from "react";
import { cn, focusRing } from "../utils/cn";
import { useLink } from "../utils/link";
import { Icon } from "./Icon";
import { Switch } from "./Switch";

/** A titled set of rows divided by hairlines, like the forms in the app. */
export function Group({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  return (
    <section className="mt-5 first:mt-0">
      {title ? <h3 className="mb-1.5 px-4 text-xs font-semibold text-mel-muted">{title}</h3> : null}
      <div className="divide-y divide-mel-line overflow-hidden rounded-3xl bg-mel-surface ring-1 ring-mel-line/70 dark:ring-white/5">{children}</div>
      {footer ? <div className="mt-1.5 px-4 text-xs text-mel-muted">{footer}</div> : null}
    </section>
  );
}

type RowProps = {
  title: string;
  detail?: string;
  /** Material Symbols name, in a soft square like in the app. */
  icon?: string;
  /** What sits at the end of the row. */
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
};

/** A row in a group. With `href` or `onClick` the whole row is pressable and gets a chevron. */
export function Row({ title, detail, icon, trailing, href, onClick }: RowProps) {
  const Link = useLink();
  const pressable = href !== undefined || onClick !== undefined;
  const classes = cn("flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left", pressable && cn("transition-colors hover:bg-mel-inset", focusRing, "focus-visible:ring-inset focus-visible:ring-offset-0"));
  const content = (
    <>
      {icon ? (
        <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] bg-mel-soft text-mel-on-soft">
          <Icon name={icon} className="text-[18px]" />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block text-base">{title}</span>
        {detail ? <span className="block text-xs text-mel-muted">{detail}</span> : null}
      </span>
      {trailing}
      {pressable ? <Icon name="chevron_right" className="text-[20px] text-mel-muted" /> : null}
    </>
  );
  if (href !== undefined) return <Link href={href} onClick={onClick} className={classes}>{content}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={classes}>{content}</button>;
  return <div className={classes}>{content}</div>;
}

export function SwitchRow({ title, detail, icon, checked, onChange, disabled, busy }: { title: string; detail?: string; icon?: string; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean; busy?: boolean }) {
  return <Row title={title} detail={detail} icon={icon} trailing={<Switch label={title} checked={checked} onChange={onChange} disabled={disabled} busy={busy} />} />;
}
