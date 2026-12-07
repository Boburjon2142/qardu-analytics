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
  Cell,
  LabelList,
} from "recharts";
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
  showGrid?: boolean;
  /** "presentation": larger text and a value on top of every bar. */
  variant?: "default" | "presentation";
  /** Writes the value above every bar (always on in presentation). */
  showValues?: boolean;
}

export function VerticalBarChart<T extends VerticalBarItem = VerticalBarItem>({
  data,
  unit = "nafar",
  height = 280,
  barColor = "#3E5BA1",
  showGrid = true,
  variant = "default",
  showValues = false,
}: VerticalBarChartProps<T>) {
  const big = variant === "presentation";
  const labels = big || showValues;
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

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: labels ? 28 : 15, right: 10, left: -10, bottom: big ? 4 : 25 }}
        >
          {showGrid && (
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#E2E8F0"
              opacity={0.8}
            />
          )}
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
          <YAxis
            tick={{ fill: "#64748B", fontSize: big && !phone ? 13 : 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val) =>
              unit === "%" ? `${val}%` : val >= 1000 ? `${Number((val / 1000).toFixed(1))}k` : val
            }
            dx={-4}
          />
          <Tooltip content={<CustomTooltip defaultUnit={unit} />} />
          <Bar
            dataKey="value"
            radius={[3, 3, 0, 0]}
            maxBarSize={big ? 80 : 48}
            animationDuration={600}
          >
            {labels && (
              <LabelList
                dataKey="value"
                position="top"
                formatter={(val: number) => (unit === "%" ? `${val}%` : barLabel(val))}
                style={{ fill: "#0F172A", fontSize: phone ? 11 : big ? 16 : 12, fontWeight: 700 }}
              />
            )}
            {chartData.map((entry, index) => (
              <Cell
                key={`bar-cell-${entry.id || index}`}
                fill={entry.color || barColor}
                className="hover:opacity-85 transition-opacity cursor-pointer"
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
