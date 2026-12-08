import React from "react";
import { HorizontalBarChart } from "@/components/charts/HorizontalBarChart";
import { VerticalBarChart } from "@/components/charts/VerticalBarChart";
import { total, type ActivityChart } from "@/features/activity/types";
import { Fit } from "./Fit";
import { Donut, PCard, type SlideContext } from "./primitives";

export function SlideChart<D>({ ctx, chart }: { ctx: SlideContext<D>; chart: ActivityChart }) {
  const unit = ctx.t(chart.unit);
  const sum = total(chart.items);
  const segments = chart.items.map((item) => ({
    ...item,
    percentage: Number(((item.count / sum) * 100).toFixed(1)),
  }));
  const portrait = ctx.stage && !ctx.wide;

  return (
    <PCard accent={chart.accent} title={chart.title} unit={chart.unit}>
      {chart.type === "donut" ? (
        <Donut ctx={ctx} forceStacked data={segments} centerLabel="Jami" centerValue={sum} unit={unit} />
      ) : chart.type === "hbars" ? (
        // Phones scroll, so the list may take the height its rows need.
        <Fit minHeight={ctx.stage ? 220 : Math.max(280, chart.items.length * 32)}>
          {(size) => (
            <HorizontalBarChart
              data={chart.items}
              unit={unit}
              barColor={chart.color}
              allowSorting={false}
              showToolbar={false}
              variant="presentation"
              keepOrder={chart.keepOrder}
              labelWidth={ctx.wide ? 180 : 150}
              height={size.h}
            />
          )}
        </Fit>
      ) : (
        <Fit minHeight={portrait ? 220 : 280}>
          {(size) => (
            <VerticalBarChart
              data={chart.items}
              unit={unit}
              barColor={chart.color}
              height={size.h}
              variant="presentation"
            />
          )}
        </Fit>
      )}
    </PCard>
  );
}
