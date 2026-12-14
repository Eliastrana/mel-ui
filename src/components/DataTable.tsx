import type { ReactNode } from "react";
import { cardSurface, cn } from "../utils/cn";

export type Column<T> = { key: string; header: string; cell: (row: T) => ReactNode; align?: "right" };

/** A plain table on a card. Scrolls sideways when it does not fit. */
export function DataTable<T>({ columns, rows, rowKey, caption }: { columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; caption: string }) {
  return (
    <div className={cn(cardSurface, "overflow-x-auto")}>
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-mel-line text-left text-xs text-mel-muted">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn("px-5 py-3 font-semibold", c.align === "right" && "text-right")}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-mel-line/60">
          {rows.map((r) => (
            <tr key={rowKey(r)} className="transition-colors hover:bg-mel-inset/60">
              {columns.map((c) => (
                <td key={c.key} className={cn("px-5 py-3", c.align === "right" && "text-right tabular-nums")}>
                  {c.cell(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
