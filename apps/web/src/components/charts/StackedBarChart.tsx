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
import { DormitoryCapacityItem } from "@/features/dashboard/types";
import { formatNumber } from "@/lib/formatters";

export interface StackedBarChartProps {
  data: DormitoryCapacityItem[];
  unit?: string;
  height?: number;
  /** "presentation": larger text and values on the bars. */
  variant?: "default" | "presentation";
}

export function StackedBarChart({
  data,
  unit = "o'rin",
  height = 300,
  variant = "default",
}: StackedBarChartProps) {
  const t = useT();
  const narrow = useIsNarrow();
  const big = variant === "presentation" && !narrow;
  const labelStyle = { fill: "#0F172A", fontSize: 13, fontWeight: 700 };
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-xs text-slate-400">
        {t("Ma'lumot mavjud emas")}
      </div>
    );
  }

  const chartData = data.map((item) => ({
    name: item.name.replace("Talabalar turar joyi", "TTJ"),
    fullName: item.name,
    totalCapacity: item.totalCapacity,
    "Band o'rinlar": item.occupiedSpots,
    "Bo'sh o'rinlar": item.vacantSpots,
    occupiedSpots: item.occupiedSpots,
    vacantSpots: item.vacantSpots,
    unit,
  }));

  return (
    <div className="w-full flex flex-col" style={{ height: narrow && variant === "default" ? Math.max(height, data.length * 52 + 60) : height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout={narrow ? "vertical" : "horizontal"}
          data={chartData}
          margin={{ top: big ? 24 : 15, right: 15, left: narrow ? 0 : -10, bottom: narrow ? 0 : 25 }}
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
              tick={big ? <WrappedTick fontSize={13} /> : { fill: "#64748B", fontSize: 11, fontWeight: 500 }}
              axisLine={{ stroke: "#E2E8F0" }}
              tickLine={false}
              interval={0}
              dy={big ? 0 : 8}
              height={big ? 48 : 30}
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
            dataKey="Band o'rinlar"
            name={t("Band o'rinlar")}
            stackId="dorm"
            fill="#3E5BA1" // Primary Blue
            radius={[0, 0, 0, 0]}
            maxBarSize={big ? 80 : 48}
          >
            {big && <LabelList dataKey="occupiedSpots" position="center" formatter={barLabel} style={{ ...labelStyle, fill: "#FFFFFF" }} />}
          </Bar>
          <Bar
            dataKey="Bo'sh o'rinlar"
            name={t("Bo'sh o'rinlar")}
            stackId="dorm"
            fill="#539883" // Success Green
            radius={narrow ? [0, 3, 3, 0] : [3, 3, 0, 0]}
            maxBarSize={big ? 80 : 48}
          >
            {big && <LabelList dataKey="totalCapacity" position="top" formatter={(v: number) => t("Jami {value}", { value: barLabel(v) }).replace(/ /g, "\u00a0")} style={labelStyle} />}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
