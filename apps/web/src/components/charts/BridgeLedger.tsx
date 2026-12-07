import React from "react";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface BridgeItem {
  id?: string;
  name: string;
  /** Signed change, or the full amount for a `total` row. */
  count: number;
  kind?: "total";
}

/**
 * A movement statement: the starting total, each increase and decrease with its sign, and the
 * resulting total. Easier to read than a waterfall chart when the steps differ a lot in size.
 */
export function BridgeLedger({
  items,
  unit = "nafar",
  caption,
}: {
  items: BridgeItem[];
  unit?: string;
  /** Name of the table for screen readers. */
  caption: string;
}) {
  const t = useT();
  const largest = Math.max(1, ...items.filter((item) => item.kind !== "total").map((item) => Math.abs(item.count)));

  return (
    <table className="w-full border-separate border-spacing-0 text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">{t("Ko'rsatkich")}</th>
          <th scope="col">{t("Miqdor")}</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const total = item.kind === "total";
          const gain = item.count >= 0;
          return (
            <tr key={item.id ?? item.name} className={cn(total && "bg-white/80")}>
              <th
                scope="row"
                className={cn(
                  "border-b border-slate-200/70 px-2 py-2 text-left align-top leading-snug",
                  total ? "font-bold text-slate-900" : "font-medium text-slate-700"
                )}
              >
                <span className="flex items-start gap-2">
                  {!total && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-sm font-bold leading-none",
                        gain ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"
                      )}
                    >
                      {gain ? "+" : "−"}
                    </span>
                  )}
                  <span>{item.name}</span>
                </span>
                {!total && (
                  <span aria-hidden="true" className="mt-1.5 block h-1.5 rounded-full bg-slate-200/70">
                    <span
                      className={cn("block h-full rounded-full", gain ? "bg-[#539883]" : "bg-[#B95E6D]")}
                      style={{ width: `${Math.max(2, (Math.abs(item.count) / largest) * 100)}%` }}
                    />
                  </span>
                )}
              </th>
              <td
                className={cn(
                  "whitespace-nowrap border-b border-slate-200/70 px-2 py-2 text-right align-top tabular-nums",
                  total ? "text-base font-extrabold text-slate-900" : gain ? "font-bold text-emerald-700" : "font-bold text-red-600"
                )}
              >
                {total ? "" : gain ? "+" : "−"}
                {formatNumber(Math.abs(item.count))}{" "}
                <span className="text-xs font-medium text-slate-500">{t(unit)}</span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
