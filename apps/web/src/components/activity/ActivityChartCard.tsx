"use client";

import React, { useState } from "react";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import { HorizontalBarChart } from "@/components/charts/HorizontalBarChart";
import { useIsNarrow } from "@/components/charts/useIsNarrow";
import { VerticalBarChart } from "@/components/charts/VerticalBarChart";
import { BridgeLedger } from "@/components/charts/BridgeLedger";
import { BarRows } from "@/components/charts/BarRows";
import { PlanBadge } from "./PlanBadge";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { total, type ActivityChart } from "@/features/activity/types";
import { useT } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";

export const withPercentages = (chart: ActivityChart) => {
  const sum = total(chart.items);
  return chart.items.map((item) => ({
    ...item,
    percentage: Number(((item.count / sum) * 100).toFixed(1)),
  }));
};

export function ActivityChartCard({
  chart,
  donutLayout: layout = "side",
}: {
  chart: ActivityChart;
  /** "stacked" puts the legend under the ring, for narrow columns. */
  donutLayout?: "side" | "stacked";
}) {
  const t = useT();
  const donutLayout = chart.legendBelow ? "stacked" : layout;
  const unit = t(chart.unit);
  const phone = useIsNarrow();
  const [view, setView] = useState(0);
  const choices = chart.views?.[view].choices;
  // Kept by name, so a year that the page's period no longer offers falls back to the first.
  const [year, setYear] = useState("");
  const choice = choices?.find((option) => option.label === year) ?? choices?.[0];
  const items = choice?.items ?? chart.views?.[view].items ?? chart.items;

  return (
    <ChartCard
      accent={chart.accent}
      title={t(chart.title)}
      subtitle={chart.description && t(chart.description)}
      unit={unit}
      headerAction={
        chart.plan ? (
          <PlanBadge plan={chart.plan} color={chart.color ?? "#3E5BA1"} />
        ) : chart.views && (
          <div role="group" aria-label={t("Davr kesimi")} className="flex rounded-lg border border-slate-200 bg-white p-0.5">
            {chart.views.map((option, index) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={view === index}
                onClick={() => setView(index)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                  view === index ? "bg-primary text-white" : "text-slate-700 hover:bg-slate-100"
                )}
              >
                {t(option.label)}
              </button>
            ))}
          </div>
        )
      }
    >
      {chart.type === "donut" ? (
        <DoughnutChart
          data={withPercentages(chart)}
          layout={donutLayout}
          fullLegend
          centerLabel={t("Jami")}
          centerValue={total(chart.items)}
          unit={unit}
          height={donutLayout !== "side" ? 220 : chart.inThirds ? 160 : 200}
          compactSide={chart.inThirds}
        />
      ) : chart.type === "bridge" ? (
        <BridgeLedger items={chart.items} unit={chart.unit} caption={t(chart.title)} />
      ) : chart.type === "hbars" && chart.list ? (
        <>
          {choice && (
            <label className="mt-1 flex items-center justify-end gap-2 text-xs font-medium text-slate-600">
              {t("O'quv yili")}
              <select
                value={choice.label}
                onChange={(event) => setYear(event.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {choices?.map((option) => (
                  <option key={option.label} value={option.label}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <BarRows
            // A rate is already a percentage, so it has no share of a total.
            data={chart.noShare || chart.unit === "%" ? items : withPercentages(chart)}
            color={chart.color}
            unit={chart.unit}
            framed={chart.inThirds}
          />
        </>
      ) : chart.type === "hbars" ? (
        <HorizontalBarChart
          data={chart.items}
          unit={unit}
          barColor={chart.color}
          allowSorting={false}
          showToolbar={false}
          keepOrder={chart.keepOrder}
          // Month names are short; other categories need the room.
          labelWidth={chart.items.every((item) => item.name.length <= 4) ? 44 : phone ? 100 : 150}
          // A handful of categories gets thicker bars in a shorter card, not wide gaps.
          minHeight={chart.items.length <= 4 ? 200 : 280}
          barSize={chart.items.length <= 4 ? 32 : 20}
          showValues={chart.showValues}
        />
      ) : (
        <VerticalBarChart
          data={chart.items}
          unit={unit}
          barColor={chart.color}
          height={250}
        />
      )}
    </ChartCard>
  );
}
