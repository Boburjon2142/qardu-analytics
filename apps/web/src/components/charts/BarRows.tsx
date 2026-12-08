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
}: {
  data: BarRow[];
  color?: string;
  unit?: string;
}) {
  // Rates are read against the whole 100%, counts against the largest of them.
  const percent = unit === "%";
  const max = percent ? 100 : Math.max(...data.map((item) => item.count), 1);
  return (
    <ul className="flex flex-1 flex-col justify-evenly gap-3 pt-2">
      {data.map((item) => (
        <li key={item.id}>
          <div className="flex items-baseline justify-between gap-3 text-xs sm:text-[13px]">
            <span className="font-medium text-slate-700">{item.name}</span>
            <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
              <span className="font-bold text-slate-900">{formatNumber(item.count)}{percent && "%"}</span>
              {item.percentage !== undefined && (
                <span className="w-11 text-right text-[11px] text-slate-500">{item.percentage}%</span>
              )}
            </span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-200/60" aria-hidden="true">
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
