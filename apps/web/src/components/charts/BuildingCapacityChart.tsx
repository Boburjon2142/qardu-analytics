"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LabelList,
} from "recharts";
import { useT } from "@/i18n/LanguageProvider";
import { CustomTooltip } from "./CustomTooltip";
import { barLabel } from "./barLabel";
import { useIsNarrow } from "./useIsNarrow";
import { WrappedTick } from "./WrappedTick";
import { CategoryTick } from "./HorizontalBarChart";
import { BuildingCapacityData } from "@/features/dashboard/types";
import { formatNumber } from "@/lib/formatters";

export interface BuildingCapacityChartProps {
  data: BuildingCapacityData[];
  unit?: string;
  height?: number;
  /** "presentation": larger text and values on the bars. */
  variant?: "default" | "presentation";
}

export function BuildingCapacityChart({
  data,
  unit = "o'rin",
  height = 300,
  variant = "default",
}: BuildingCapacityChartProps) {
  const t = useT();
  const narrow = useIsNarrow();
  const big = variant === "presentation" && !narrow;
  const labelStyle = { fill: "#FFFFFF", fontSize: 13, fontWeight: 700 };
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-xs text-slate-400">
        {t("Ma'lumot mavjud emas")}
      </div>
    );
  }

  const chartData = data.map((item) => ({
    name: item.name,
    type: item.type,
    "Loyiha sig'imi": item.capacity,
    "Haqiqiy bandlik": item.occupancy,
    capacity: item.capacity,
    occupancy: item.occupancy,
    unit,
  }));

  return (
    <div className="w-full flex flex-col" style={{ height: narrow && variant === "default" ? Math.max(height, data.length * 52 + 60) : height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout={narrow ? "vertical" : "horizontal"}
          data={chartData}
          margin={{ top: big ? 24 : 15, right: 15, left: narrow ? 0 : -10, bottom: narrow ? 0 : 10 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#E2E8F0"
            opacity={0.8}
          />
          {narrow ? (
            <XAxis
              type="number"
              tick={{ fill: "#64748B", fontSize: 11 }}
              axisLine={{ stroke: "#E2E8F0" }}
              tickLine={false}
              tickFormatter={(val) => formatNumber(val)}
            />
          ) : (
            <XAxis
              dataKey="name"
              axisLine={{ stroke: "#E2E8F0" }}
              tickLine={false}
              interval={0}
              // On slides the line length follows the room each building has.
              tick={<WrappedTick maxChars={big ? undefined : 14} fontSize={big ? 13 : 11} />}
              height={big ? 62 : 56}
            />
          )}
          {narrow ? (
            <YAxis
              type="category"
              dataKey="name"
              width={104}
              interval={0}
              axisLine={false}
              tickLine={false}
              tick={<CategoryTick fontSize={11} maxChars={15} />}
            />
          ) : (
            <YAxis
              tick={{ fill: "#64748B", fontSize: big ? 13 : 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val) => formatNumber(val)}
              dx={-4}
            />
          )}
          <Tooltip content={<CustomTooltip defaultUnit={unit} />} />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            wrapperStyle={{ paddingBottom: 12, fontSize: big ? 15 : 12 }}
          />
          <Bar
            dataKey="Loyiha sig'imi"
            name={t("Loyiha sig'imi")}
            fill="#5C61A2" // Deep Indigo
            radius={narrow ? [0, 3, 3, 0] : [3, 3, 0, 0]}
            maxBarSize={36}
          >
            {big && <LabelList dataKey="capacity" position="center" angle={-90} formatter={barLabel} style={labelStyle} />}
          </Bar>
          <Bar
            dataKey="Haqiqiy bandlik"
            name={t("Haqiqiy bandlik")}
            fill="#5099AC" // Accent Cyan
            radius={narrow ? [0, 3, 3, 0] : [3, 3, 0, 0]}
            maxBarSize={36}
          >
            {big && <LabelList dataKey="occupancy" position="center" angle={-90} formatter={barLabel} style={labelStyle} />}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
