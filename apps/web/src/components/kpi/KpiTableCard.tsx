import React from "react";
import { ChartCard } from "@/components/dashboard/ChartCard";
import type { KpiTable } from "@/features/kpi/view";
import { useT } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";

/** A comparison table: first column fixed while the rest scrolls sideways on narrow screens. */
export function KpiTableCard({ table }: { table: KpiTable }) {
  const t = useT();
  const title = t(table.title);
  const cell = "whitespace-nowrap px-2 py-2 sm:px-3";

  return (
    <ChartCard accent={table.accent} title={title} subtitle={table.description && t(table.description)}>
      <p className="mb-1 text-right text-[11px] font-medium text-slate-500 sm:hidden">
        {t("Jadvalni yon tomonga suring")} →
      </p>
      <div className="-mx-1 overflow-x-auto" tabIndex={0} role="region" aria-label={title}>
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-xs sm:min-w-[640px] sm:text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr>
              {table.columns.map((column, index) => (
                <th
                  key={column.label}
                  scope="col"
                  className={cn(
                    "border-b border-slate-200 bg-white/80 px-2 py-2 sm:px-3 text-xs font-semibold leading-tight text-slate-600",
                    column.numeric ? "text-right" : "text-left",
                    index === 0 && "sticky left-0 z-10"
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.id} className="group">
                {row.cells.map((value, index) => {
                  const classes = cn(
                    cell,
                    "border-b border-slate-100 group-hover:bg-slate-50",
                    table.columns[index].numeric ? "text-right tabular-nums text-slate-800" : "bg-white text-left font-medium text-slate-900",
                    index === 0 && "sticky left-0 z-10 min-w-[8.5rem] whitespace-normal"
                  );
                  return index === 0 ? (
                    <th key={index} scope="row" className={classes}>
                      {value}
                    </th>
                  ) : (
                    <td key={index} className={classes}>
                      {value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          {table.footer && (
            <tfoot>
              <tr>
                {table.footer.map((value, index) => (
                  <th
                    key={index}
                    scope={index === 0 ? "row" : undefined}
                    className={cn(
                      cell,
                      "bg-slate-100 font-bold text-slate-900",
                      table.columns[index].numeric ? "text-right tabular-nums" : "text-left",
                      index === 0 && "sticky left-0 z-10"
                    )}
                  >
                    {value}
                  </th>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </ChartCard>
  );
}
