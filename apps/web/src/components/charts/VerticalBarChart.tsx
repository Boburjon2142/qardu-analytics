"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from "recharts";
import { isYearSeries, yearChange } from "@/features/activity/types";
import { useT } from "@/i18n/LanguageProvider";
import { CustomTooltip } from "./CustomTooltip";
import { barLabel } from "./barLabel";
import { useIsNarrow } from "./useIsNarrow";
import { WrappedTick } from "./WrappedTick";

export interface VerticalBarItem {
  id?: string;
  name: string;
  count: number;
  percentage?: number;
  color?: string;
}

export interface VerticalBarChartProps<T extends VerticalBarItem = VerticalBarItem> {
  data: T[];
  unit?: string;
  height?: number;
  barColor?: string;
  /** "presentation": larger text and wider bars. */
  variant?: "default" | "presentation";
}

export function VerticalBarChart<T extends VerticalBarItem = VerticalBarItem>({
  data,
  unit = "nafar",
  height = 280,
  barColor = "#3E5BA1",
  variant = "default",
}: VerticalBarChartProps<T>) {
  const big = variant === "presentation";
  const phone = useIsNarrow();
  const fontSize = big && !phone ? 14 : 11;
  const t = useT();
  // On the narrowest phones more than three labels collide unless slanted.
  const slant = useIsNarrow(380) && data.length > 3;
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[280px] text-xs text-slate-400">
        {t("Ma'lumot mavjud emas")}
      </div>
    );
  }

  const chartData = data.map((item) => ({
    ...item,
    value: item.count,
    unit,
  }));

  // Over a series of years the latest one is the headline: it keeps the full colour and the
  // change against the year before is written above the plot.
  const years = isYearSeries(data);
  const last = data.length - 1;
  const change = yearChange(data, unit, t("foiz band"));

  return (
    <div className="w-full flex flex-col" style={{ height }}>
      {change && (
        <p className={`flex flex-wrap justify-end gap-x-1.5 ${big ? "text-sm" : "text-xs"}`}>
          <span className="font-bold text-slate-900">{change}</span>
          <span className="font-medium text-slate-500">{t("o'tgan yilga nisbatan")}</span>
        </p>
      )}
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 24, right: 0, left: slant ? 20 : 0, bottom: 4 }}
            barCategoryGap="25%"
          >
            <XAxis
              dataKey="name"
              tick={{ fill: "#64748B", fontSize: 11, fontWeight: 500 }}
              axisLine={{ stroke: "#E2E8F0" }}
              tickLine={false}
              interval={0}
              dy={big && !slant ? 0 : 8}
              {...(slant
                ? { angle: -40, textAnchor: "end" as const, height: 56 }
                : big
                  ? { tick: <WrappedTick fontSize={fontSize} maxLines={2} />, height: 48 }
                  : {})}
            />
            {/* Every bar carries its value, so the axis only fixes the zero baseline. */}
            <YAxis hide domain={[0, "dataMax"]} />
            <Tooltip content={<CustomTooltip defaultUnit={unit} />} />
            <Bar
              dataKey="value"
              radius={[4, 4, 0, 0]}
              maxBarSize={big ? 112 : 72}
              animationDuration={600}
            >
              <LabelList
                dataKey="value"
                position="top"
                formatter={(val: number) => (unit === "%" ? `${val}%` : barLabel(val))}
                style={{ fill: "#0F172A", fillOpacity: 1, fontSize: phone ? 11 : big ? 16 : 12, fontWeight: 700 }}
              />
              {chartData.map((entry, index) => (
                <Cell
                  key={`bar-cell-${entry.id || index}`}
                  fill={entry.color || barColor}
                  fillOpacity={years && index !== last ? 0.65 : 1}
                  className="hover:opacity-85 transition-opacity cursor-pointer"
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
