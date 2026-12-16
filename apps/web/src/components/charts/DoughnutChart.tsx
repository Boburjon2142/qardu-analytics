"use client";

import React, { useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber, formatPercentage } from "@/lib/formatters";
import { useIsNarrow } from "./useIsNarrow";

export interface DoughnutSegment {
  id?: string;
  name: string;
  count: number;
  percentage?: number;
  color?: string;
}

export interface DoughnutChartProps<T extends DoughnutSegment = DoughnutSegment> {
  data: T[];
  centerValue?: string | number;
  centerLabel?: string;
  unit?: string;
  height?: number;
  colors?: string[];
  showLegend?: boolean;
  /** "stacked": legend below the ring. "side": legend beside the ring on md+ screens. */
  layout?: "stacked" | "side";
  /** "presentation": text scales with the ring and the legend is never clipped. */
  variant?: "default" | "presentation";
  /** Show every legend row instead of scrolling a long stacked legend. */
  fullLegend?: boolean;
  /** "side" in a narrow card: keep the legend beside a smaller ring. */
  compactSide?: boolean;
}

const DEFAULT_PALETTE = [
  "#3E5BA1", // Primary Blue
  "#5C61A2", // Deep Indigo
  "#5099AC", // Accent Cyan
  "#539883", // Success Green
  "#C59752", // Amber
  "#B56989", // Pink
  "#7D6EAC", // Purple
  "#509A95", // Teal
  "#BE7C52", // Orange
  "#7075B0", // Indigo light
  "#6387BC", // Blue light
  "#609ABA", // Sky
];

export function DoughnutChart<T extends DoughnutSegment = DoughnutSegment>({
  data,
  centerValue,
  centerLabel = "Jami",
  unit = "nafar",
  height = 260,
  colors = DEFAULT_PALETTE,
  showLegend = true,
  layout = "stacked",
  variant = "default",
  fullLegend = false,
  compactSide = false,
}: DoughnutChartProps<T>) {
  const t = useT();
  const side = layout === "side";
  const big = variant === "presentation";
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  // The value ("24 500") must fit the ring's hole on one line: ~3.6em wide, hole ~0.55 of height.
  const valueSize = clamp(Math.round(height * 0.09), 18, 56);
  const labelSize = clamp(Math.round(height * 0.03), 11, 17);
  const legendSize = clamp(Math.round(height * 0.05), 16, 19);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  // A smaller ring on a phone, so the ring and its legend are seen together.
  const phone = useIsNarrow();
  const ringHeight = phone && !big ? Math.min(height, 172) : height;
  // The label stays inside the ring's hole.
  const centerWidth = big ? Math.round(height * 0.5) : phone ? 80 : 96;
  // A small ring's hole cannot hold a long name over the figure without running into the ring;
  // the legend row under the pointer is highlighted and already carries the name.
  const nameInHole = big || !showLegend || ringHeight > 200;

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[260px] text-xs text-slate-400">
        {t("Ma'lumot mavjud emas")}
      </div>
    );
  }

  // Pre-calculate sum for center if not explicitly provided
  const totalSum = data.reduce((acc, curr) => acc + (curr.count || 0), 0);
  const displayCenterValue =
    centerValue !== undefined
      ? typeof centerValue === "number"
        ? formatNumber(centerValue)
        : centerValue
      : formatNumber(totalSum);

  const chartData = data.map((item, idx) => ({
    ...item,
    value: item.count,
    color: item.color || colors[idx % colors.length],
    unit,
  }));

  const activeItem = activeIndex !== null ? chartData[activeIndex] : null;
  const activeShare = activeItem
    ? typeof activeItem.percentage === "number"
      ? activeItem.percentage
      : totalSum > 0
        ? Number(((activeItem.count / totalSum) * 100).toFixed(1))
        : null
    : null;

  // On a page the side layout follows the card's own width, not the screen's: in a narrow card
  // the legend goes under the ring. A slide is always wide, so it follows the screen.
  const fluid = side && !big;

  const chart = (
    <div
      className={
        side
          ? big
            ? "flex flex-col md:flex-row md:items-center gap-5 w-full flex-1 md:justify-center md:gap-16"
            : compactSide
              ? "flex flex-col gap-3 w-full flex-1 [@container(min-width:23rem)]:flex-row [@container(min-width:23rem)]:items-center"
              : "flex flex-col gap-5 w-full flex-1 [@container(min-width:33rem)]:flex-row [@container(min-width:33rem)]:items-center"
          : "flex flex-col items-center justify-start w-full"
      }
    >
      {/* Chart Canvas with Center Text Overlay */}
      <div
        className={
          fluid
            ? compactSide
              ? "relative w-full [@container(min-width:23rem)]:w-[var(--d)] [@container(min-width:23rem)]:shrink-0"
              : "relative w-full [@container(min-width:33rem)]:w-[var(--d)] [@container(min-width:33rem)]:shrink-0"
            : side
              ? "relative w-full md:w-[var(--d)] md:shrink-0"
              : "relative w-full"
        }
        style={{ height: ringHeight, ["--d" as string]: `${ringHeight}px` }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="56%"
              outerRadius="94%"
              paddingAngle={2}
              onMouseEnter={(_, index) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
              animationDuration={600}
            >
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${entry.id || index}`}
                  fill={entry.color}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  className="transition-all duration-200 cursor-pointer"
                  opacity={activeIndex === null || activeIndex === index ? 1 : 0.4}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Center label: shows overall total, or the hovered segment */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className="flex flex-col items-center justify-center text-center"
            style={{ width: centerWidth }}
          >
            {activeItem ? (
              <>
                {nameInHole && (
                  <span
                    className="text-[10px] font-medium text-slate-500 leading-[1.15] line-clamp-3 break-words [text-wrap:balance]"
                    style={big ? { fontSize: labelSize, lineHeight: 1.2 } : undefined}
                    title={activeItem.name}
                  >
                    {activeItem.name}
                  </span>
                )}
                <span
                  className="mt-0.5 whitespace-nowrap text-lg font-extrabold text-slate-900 tracking-tight tabular-nums"
                  style={big ? { fontSize: valueSize, lineHeight: 1.1 } : undefined}
                >
                  {formatNumber(activeItem.count)}
                </span>
                <span
                  className="text-[10px] font-semibold text-slate-500 tabular-nums"
                  style={big ? { fontSize: labelSize, lineHeight: 1.2 } : undefined}
                >
                  {activeShare !== null ? formatPercentage(activeShare) : unit}
                </span>
              </>
            ) : (
              <>
                <span
                  className="text-[9px] font-medium text-slate-500 uppercase tracking-normal leading-tight"
                  style={big ? { fontSize: labelSize, lineHeight: 1.2 } : undefined}
                >
                  {t(centerLabel)}
                </span>
                <span
                  className="whitespace-nowrap text-xl font-black text-slate-900 tracking-tight tabular-nums"
                  style={big ? { fontSize: valueSize, lineHeight: 1.1 } : undefined}
                >
                  {displayCenterValue}
                </span>
                {unit && typeof centerValue !== "string" && (
                  <span
                    className="text-[10px] text-slate-400 font-medium"
                    style={big ? { fontSize: labelSize, lineHeight: 1.2 } : undefined}
                  >
                    {unit}
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Legend */}
      {showLegend && (
        <div
          className={
            side
              ? `min-w-0 w-full ${
                big
                  ? "md:border-l md:border-slate-100 md:pl-5 md:grow-0 md:basis-[38rem]"
                  : compactSide
                    ? "border-t border-slate-100 pt-3 [@container(min-width:23rem)]:flex-1 [@container(min-width:23rem)]:border-l [@container(min-width:23rem)]:border-t-0 [@container(min-width:23rem)]:pl-2 [@container(min-width:23rem)]:pt-0"
                    : "border-t border-slate-100 pt-3 [@container(min-width:33rem)]:flex-1 [@container(min-width:33rem)]:border-l [@container(min-width:33rem)]:border-t-0 [@container(min-width:33rem)]:pl-5 [@container(min-width:33rem)]:pt-0"
              } ${
                chartData.length > 6
                  ? `space-y-0.5 md:space-y-0 md:gap-x-8 ${big ? "md:columns-[24rem]" : "md:columns-[17rem]"}`
                  : "space-y-0.5"
              }`
              : `w-full mt-4 pt-3 border-t border-slate-100 space-y-1 pr-1 ${
                  big || fullLegend ? "" : "max-h-[170px] overflow-y-auto"
                }`
          }
          style={
            !side && !big && !fullLegend && chartData.length > 6
              ? {
                  maskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
                  WebkitMaskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
                }
              : undefined
          }
        >
          {chartData.map((item, idx) => (
            <div
              key={`legend-${item.id || idx}`}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              className={`flex items-center justify-between text-xs py-1 px-1.5 rounded-lg max-sm:py-0.5 break-inside-avoid transition-colors cursor-pointer ${
                activeIndex === idx ? "bg-slate-100" : "hover:bg-slate-50"
              }`}
              style={
                big
                  ? { fontSize: legendSize, lineHeight: 1.35, paddingBlock: Math.round(legendSize * 0.2) }
                  : undefined
              }
            >
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: item.color,
                    ...(big ? { width: legendSize * 0.7, height: legendSize * 0.7 } : {}),
                  }}
                />
                <span className={`text-slate-700 font-medium ${big || side ? "" : "truncate"}`} title={item.name}>
                  {item.name}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-semibold text-slate-900">
                  {formatNumber(item.count)}
                </span>
                {typeof item.percentage === "number" && (
                  <span
                    className="text-[11px] font-medium text-slate-400 min-w-[38px] text-right"
                    style={big ? { fontSize: legendSize - 2, minWidth: legendSize * 3 } : undefined}
                  >
                    {formatPercentage(item.percentage)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return fluid ? <div className="flex w-full flex-1 flex-col [container-type:inline-size]">{chart}</div> : chart;
}
