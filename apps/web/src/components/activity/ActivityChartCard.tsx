import React from "react";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import { HorizontalBarChart } from "@/components/charts/HorizontalBarChart";
import { VerticalBarChart } from "@/components/charts/VerticalBarChart";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { total, type ActivityChart } from "@/features/activity/types";
import { useT } from "@/i18n/LanguageProvider";

export const withPercentages = (chart: ActivityChart) => {
  const sum = total(chart.items);
  return chart.items.map((item) => ({
    ...item,
    percentage: Number(((item.count / sum) * 100).toFixed(1)),
  }));
};

export function ActivityChartCard({
  chart,
  donutLayout = "side",
}: {
  chart: ActivityChart;
  /** "stacked" puts the legend under the ring, for narrow columns. */
  donutLayout?: "side" | "stacked";
}) {
  const t = useT();
  const unit = t(chart.unit);

  return (
    <ChartCard accent={chart.accent} title={t(chart.title)} unit={unit}>
      {chart.type === "donut" ? (
        <DoughnutChart
          data={withPercentages(chart)}
          layout={donutLayout}
          fullLegend
          centerLabel={t("Jami")}
          centerValue={total(chart.items)}
          unit={unit}
          height={donutLayout === "side" ? 200 : 220}
        />
      ) : chart.type === "hbars" ? (
        <HorizontalBarChart
          data={chart.items}
          unit={unit}
          barColor={chart.color}
          allowSorting={false}
          showToolbar={false}
          labelWidth={150}
          minHeight={280}
        />
      ) : (
        <VerticalBarChart data={chart.items} unit={unit} barColor={chart.color} height={250} />
      )}
    </ChartCard>
  );
}
