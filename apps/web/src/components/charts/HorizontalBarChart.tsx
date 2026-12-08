"use client";

import React, { useState, useMemo } from "react";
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
import {
  ArrowUpDown,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { CustomTooltip } from "./CustomTooltip";
import { barLabel } from "./barLabel";
import { wrapLabel } from "./WrappedTick";
import { useIsNarrow } from "./useIsNarrow";
import { formatNumber } from "@/lib/formatters";

export interface HorizontalBarItem {
  id?: string;
  name: string;
  count: number;
  secondaryCount?: number;
  percentage?: number;
  color?: string;
  dscCount?: number;
  phdCount?: number;
}

export interface HorizontalBarChartProps<T extends HorizontalBarItem = HorizontalBarItem> {
  data: T[];
  unit?: string;
  barColor?: string;
  allowSorting?: boolean;
  minHeight?: number;
  /** Hide search/sort controls (e.g. presentation mode). */
  showToolbar?: boolean;
  /** Fixed chart height; overrides the data-driven height. */
  height?: number;
  /** Room for the category names. */
  labelWidth?: number;
  /** "presentation": larger text and a value at the end of every bar. */
  variant?: "default" | "presentation";
  /** Writes the value at the end of every bar (always on in presentation). */
  showValues?: boolean;
  /** Keeps the given order (e.g. months) instead of starting sorted by value. */
  keepOrder?: boolean;
  /** Bar thickness on screen. */
  barSize?: number;
}

/**
 * Category name beside a bar. Wrapped here because Recharts' own wrapping measures the text
 * without the tick font and lets long names run off the left edge.
 */
export function CategoryTick({
  x = 0,
  y = 0,
  payload,
  maxChars,
  fontSize,
}: {
  x?: number;
  y?: number;
  payload?: { value: string };
  maxChars: number;
  fontSize: number;
}) {
  const lines = wrapLabel(payload?.value ?? "", maxChars, 3);
  const lineHeight = fontSize + 1;
  return (
    <text x={x} y={y} textAnchor="end" fill="#1E293B" fontSize={fontSize} fontWeight={500}>
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 4 - ((lines.length - 1) * lineHeight) / 2 : lineHeight}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

export function HorizontalBarChart<T extends HorizontalBarItem = HorizontalBarItem>({
  data,
  unit = "nafar",
  barColor = "#5C61A2",
  allowSorting = true,
  minHeight = 460,
  showToolbar = true,
  height,
  labelWidth = 190,
  variant = "default",
  showValues = false,
  keepOrder = false,
  barSize = 20,
}: HorizontalBarChartProps<T>) {
  const big = variant === "presentation";
  const labels = big || showValues;
  const t = useT();
  const phone = useIsNarrow();
  const fontSize = big ? 14 : phone ? 11 : 12;
  // Names must leave the bars most of a phone's width.
  const nameWidth = phone ? Math.min(labelWidth, 124) : labelWidth;
  const [sortOrder, setSortOrder] = useState<"desc" | "asc" | "dsc" | "default">(
    keepOrder ? "default" : "desc"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const filteredData = useMemo(() => {
    if (!data) return [];
    if (!searchQuery.trim()) return data;
    return data.filter((item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
    );
  }, [data, searchQuery]);

  const sortedData = useMemo(() => {
    const copy = [...filteredData];
    if (sortOrder === "desc") {
      return copy.sort((a, b) => b.count - a.count);
    }
    if (sortOrder === "asc") {
      return copy.sort((a, b) => a.count - b.count);
    }
    if (sortOrder === "dsc") {
      return copy.sort((a, b) => (b.dscCount ?? 0) - (a.dscCount ?? 0));
    }
    return copy;
  }, [filteredData, sortOrder]);

  const chartData = sortedData.map((item) => ({
    ...item,
    value: item.count,
    unit,
  }));

  const cycleSort = () => {
    if (sortOrder === "desc") setSortOrder("asc");
    else if (sortOrder === "asc") setSortOrder("dsc");
    else if (sortOrder === "dsc") setSortOrder("default");
    else setSortOrder("desc");
  };

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-xs text-slate-400">
        {t("Ma'lumot mavjud emas")}
      </div>
    );
  }

  // Names wrap to three lines on a phone, so every row needs the room for them.
  const dynamicHeight =
    phone && !big
      ? Math.max(height ?? 0, chartData.length * 40 + 40)
      : (height ?? Math.max(minHeight, chartData.length * 38));

  return (
    <div className="w-full flex flex-col">
      {/* Search and Sorting Toolbar */}
      {showToolbar && (
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 mb-3 pb-3 border-b border-slate-100">
        {/* Search */}
        <div className="relative flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("Fakultet nomi bo'yicha qidirish...")}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition-all"
          />
        </div>

        {/* Sorting Control */}
        {allowSorting && (
          <div className="flex items-center gap-2 self-end sm:self-center">
            <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
              {t("Saralash:")}
            </span>
            <button
              type="button"
              onClick={cycleSort}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors border border-slate-200/60"
              title={t("Saralash tartibi")}
            >
              {sortOrder === "desc" && (
                <>
                  <ArrowDownWideNarrow className="w-3.5 h-3.5 text-primary" />
                  <span>{t("Jami o'qituvchilar (kamayish)")}</span>
                </>
              )}
              {sortOrder === "asc" && (
                <>
                  <ArrowUpNarrowWide className="w-3.5 h-3.5 text-primary" />
                  <span>{t("Jami o'qituvchilar (o'sish)")}</span>
                </>
              )}
              {sortOrder === "dsc" && (
                <>
                  <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t("Fan doktorlari bo'yicha")}</span>
                </>
              )}
              {sortOrder === "default" && (
                <>
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>{t("Birlamchi ro'yxat")}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
      )}

      {chartData.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500">
          {t("“{query}” so'rovi bo'yicha fakultet topilmadi.", { query: searchQuery })}
        </div>
      ) : (
        /* Horizontal Bar Chart Canvas */
        <div className="w-full" style={{ height: dynamicHeight }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={chartData}
              margin={{ top: 10, right: labels ? 64 : 30, left: 10, bottom: big ? 0 : 10 }}
            >
              {!keepOrder && (
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#E2E8F0"
                  opacity={0.8}
                />
              )}
              <XAxis
                type="number"
                // With the values written out, the longest bar may take the whole width.
                domain={keepOrder ? [0, "dataMax"] : undefined}
                hide={keepOrder}
                tick={{ fill: "#64748B", fontSize: big ? 13 : 11 }}
                axisLine={{ stroke: "#E2E8F0" }}
                tickLine={false}
                tickFormatter={(val) => (unit === "%" ? `${val}%` : formatNumber(val))}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={
                  // About 0.58em per character.
                  <CategoryTick
                    fontSize={fontSize}
                    maxChars={Math.floor((nameWidth - 10) / (fontSize * 0.58))}
                  />
                }
                axisLine={false}
                tickLine={false}
                width={nameWidth}
                interval={0}
              />
              <Tooltip content={<CustomTooltip defaultUnit={unit} />} />
              <Bar
                dataKey="value"
                radius={[0, 3, 3, 0]}
                barSize={big ? undefined : barSize}
                maxBarSize={big ? 34 : undefined}
                animationDuration={600}
              >
                {labels && (
                  <LabelList
                    dataKey="value"
                    position="right"
                    formatter={(val: number) => (unit === "%" ? `${val}%` : barLabel(val))}
                    style={{ fill: "#0F172A", fontSize: big ? 14 : 12, fontWeight: 700 }}
                  />
                )}
                {chartData.map((entry, index) => (
                  <Cell
                    key={`hbar-cell-${entry.id || index}`}
                    fill={entry.color || barColor}
                    className="hover:opacity-85 transition-opacity cursor-pointer"
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
