import React from "react";
import { formatNumber } from "@/lib/formatters";

export interface BarRow {
  id: string;
  name: string;
  count: number;
  percentage?: number;
  color?: string;
}

/**
 * Horizontal bars as a list: the name and figures sit above each bar, so the bar gets the full
 * width of the card and no column is kept empty for the names.
 */
export function BarRows({
  data,
  color = "#3E5BA1",
  unit,
  framed = false,
}: {
  data: BarRow[];
  color?: string;
  unit?: string;
  /** A few rows in a tall card: each in its own tinted block, with a larger figure. */
  framed?: boolean;
}) {
  // Rates are read against the whole 100%, counts against the largest of them.
  const percent = unit === "%";
  const max = percent ? 100 : Math.max(...data.map((item) => item.count), 1);
  return (
    <ul className={`flex flex-1 flex-col justify-evenly ${framed ? "gap-1.5" : "gap-3 pt-2"}`}>
      {data.map((item) => (
        <li key={item.id} className={framed ? "rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-1.5" : undefined}>
          <div className="flex items-baseline justify-between gap-3 text-xs sm:text-[13px]">
            <span className={framed ? "text-sm font-semibold text-slate-800" : "font-medium text-slate-700"}>{item.name}</span>
            <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
              <span className={framed ? "text-lg font-extrabold text-slate-900" : "font-bold text-slate-900"}>{formatNumber(item.count)}{percent && "%"}</span>
              {item.percentage !== undefined && (
                <span
                  className={
                    framed
                      ? "w-14 rounded-md bg-white py-0.5 text-center text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200"
                      : "w-11 text-right text-[11px] text-slate-500"
                  }
                >
                  {item.percentage}%
                </span>
              )}
            </span>
          </div>
          <div
            className={`mt-1 ${framed ? "h-2" : "h-2.5"} overflow-hidden rounded-full bg-slate-200/60`}
            aria-hidden="true"
          >
            <div
              className="h-full min-w-[6px] rounded-full"
              style={{ width: `${(item.count / max) * 100}%`, backgroundColor: item.color ?? color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
