"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Maximize2 } from "lucide-react";
import { StatDetailDialog } from "@/components/dashboard/StatDetailDialog";
import { useIsNarrow } from "@/components/charts/useIsNarrow";
import { changeText, yearChange, type ActivityChart } from "@/features/activity/types";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const signed = (value: number) =>
  value > 0 ? `+${formatNumber(value)}` : value < 0 ? `−${formatNumber(-value)}` : "0";

/**
 * Small year-by-year bars of one figure. Pressing them opens the full chart with a table of
 * every year.
 */
export function HeadlineTrend({
  chart,
  compact = false,
  dense = false,
}: {
  chart: ActivityChart;
  /** Bars only, small enough for one row of a list. */
  compact?: boolean;
  /** Lower bars, for a dense card. */
  dense?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { items } = chart;
  const latest = items[items.length - 1];
  const max = Math.max(...items.map((item) => item.count));
  const change = yearChange(items, chart.unit, t("foiz band"));
  const title = t(chart.title);
  const [byMonth, setByMonth] = useState(false);
  // Twelve upright bars with their values do not fit a phone; lying bars do.
  const narrow = useIsNarrow();
  const months = chart.months?.map((month) => ({ ...month, name: t(month.name) }));
  const monthly = byMonth && months;
  const rows = monthly ? months : items;
  const shown: ActivityChart = monthly
    ? {
        ...chart,
        type: narrow ? "hbars" : "bars",
        title: t("{year}: oylar kesimida", { year: latest.name }),
        showValues: true,
        keepOrder: true,
        items: months,
      }
    : chart;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setByMonth(false);
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={change ? `${title}: ${change}` : title}
        title={title}
        className={cn(
          "flex shrink-0 flex-col items-stretch bg-white/80 ring-1 ring-slate-200 transition hover:bg-white hover:shadow-card hover:ring-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          compact ? "w-11 rounded-md p-1" : "w-[88px] rounded-xl px-2 max-sm:w-[70px] max-sm:rounded-lg max-sm:px-1.5",
          !compact && (dense ? "gap-0.5 py-1" : "gap-1 py-1.5")
        )}
      >
        <span
          className={cn("flex items-end justify-between", compact ? "h-4 gap-px" : dense ? "h-5 gap-[3px] [@media(max-height:760px)]:h-4" : "h-8 gap-[3px] max-sm:h-5 max-sm:gap-0.5")}
          aria-hidden="true"
        >
          {items.map((item, i) => (
            <span
              key={item.id}
              className="flex-1 rounded-t-[2px]"
              style={{
                // Measured from zero, like the full chart.
                height: `${max > 0 ? (item.count / max) * 100 : 0}%`,
                backgroundColor: chart.color,
                opacity: i === items.length - 1 ? 1 : 0.5,
              }}
            />
          ))}
        </span>
        {!compact && (
          <span className="flex items-center justify-between gap-1">
            <span className="whitespace-nowrap text-[11px] font-bold text-slate-900 max-sm:text-[10px]">
              {yearChange(items, chart.unit, t("f.b."))}
            </span>
            <Maximize2 className="h-3 w-3 shrink-0 text-slate-500" aria-hidden="true" />
          </span>
        )}
      </button>

      {/* The corner it sits in is its own layer, so the dialog is mounted on the body. */}
      {open && createPortal(
        <StatDetailDialog
          detail={{ title, value: latest.count, unit: t(chart.unit), charts: [shown] }}
          onClose={() => setOpen(false)}
          toolbar={
            months && (
              <div
                role="group"
                aria-label={t("Davr kesimi")}
                className="inline-flex gap-1 rounded-xl border border-slate-200 bg-white p-1"
              >
                {[false, true].map((value) => (
                  <button
                    key={String(value)}
                    type="button"
                    aria-pressed={byMonth === value}
                    onClick={() => setByMonth(value)}
                    className={cn(
                      "min-h-9 rounded-lg px-4 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      byMonth === value ? "bg-primary text-white" : "text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    {value ? t("Oylar") : t("Yillar")}
                  </button>
                ))}
              </div>
            )
          }
        >
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-[13px] tabular-nums sm:text-sm">
              <caption className="sr-only">{monthly ? t(shown.title) : title}</caption>
              <thead className="text-xs text-slate-500">
                <tr className="border-b border-slate-200">
                  <th scope="col" className="px-1.5 py-2 sm:px-3 text-left font-semibold">{monthly ? t("Oy") : t("O'quv yili")}</th>
                  <th scope="col" className="px-1.5 py-2 sm:px-3 text-right font-semibold">{chart.unit === "nafar" || chart.unit === "ta" ? t("Soni") : t("Qiymat")}</th>
                  <th scope="col" className="px-1.5 py-2 sm:px-3 text-right font-semibold">{t("Farqi")}</th>
                  <th scope="col" className="px-1.5 py-2 sm:px-3 text-right font-semibold">{t("O'zgarish")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {/* Newest first; each row is still compared with the one before it. */}
                {rows.map((item, i) => (
                  <tr key={item.id}>
                    <th scope="row" className="px-1.5 py-2 sm:px-3 text-left font-medium text-slate-700">{item.name}</th>
                    <td className="whitespace-nowrap px-1.5 py-2 sm:px-3 text-right font-bold text-slate-900">
                      {formatNumber(item.count)}
                    </td>
                    {/* The first row has nothing to compare with, which is not a change of zero. */}
                    <td className="whitespace-nowrap px-1.5 py-2 sm:px-3 text-right text-slate-700">
                      {i === 0 ? "—" : signed(Number((item.count - rows[i - 1].count).toFixed(1)))}
                    </td>
                    <td className="whitespace-nowrap px-1.5 py-2 sm:px-3 text-right text-slate-700">
                      {(i > 0 && changeText(rows[i - 1].count, item.count, chart.unit, t(narrow ? "f.b." : "foiz band"))) || "—"}
                    </td>
                  </tr>
                )).reverse()}
              </tbody>
            </table>
          </div>
        </StatDetailDialog>,
        document.body
      )}
    </>
  );
}
