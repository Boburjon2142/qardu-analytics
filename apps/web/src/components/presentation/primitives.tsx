"use client";

import React from "react";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import type { DashboardDataset } from "@/features/dashboard/types";
import { cn } from "@/lib/utils";
import { useT, type TFunction } from "@/i18n/LanguageProvider";
import { CARD_THEMES, type CardAccent } from "@/components/dashboard/cardThemes";
import { Fit, type FitSize } from "./Fit";

export interface SlideContext<D = DashboardDataset> {
  data: D;
  /** Two or more columns fit (wide landscape stage or wide scrolling layout). */
  wide: boolean;
  /** Fixed-size stage (content fills it) versus natural scrolling layout (phones). */
  stage: boolean;
  t: TFunction;
}

export interface SlideDef<D = DashboardDataset> {
  id: string;
  title: string;
  render: (ctx: SlideContext<D>) => React.ReactNode;
}

/* ---------- layout primitives ---------- */

export function SlideGrid({
  ctx,
  cols,
  children,
}: {
  ctx: Pick<SlideContext, "wide" | "stage">;
  cols: number;
  children: React.ReactNode;
}) {
  const count = React.Children.count(children);
  const columns = ctx.wide ? cols : 1;
  const rows = Math.ceil(count / columns);
  return (
    <div
      className={cn("grid gap-4", ctx.stage && "min-h-0 flex-1")}
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        ...(ctx.stage ? { gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` } : {}),
      }}
    >
      {children}
    </div>
  );
}

export function PCard({
  title,
  unit,
  accent,
  children,
}: {
  title: string;
  unit?: string;
  accent: CardAccent;
  children: React.ReactNode;
}) {
  const t = useT();
  const theme = CARD_THEMES[accent];
  return (
    <section
      className={cn(
        "flex min-h-0 min-w-0 flex-col rounded-2xl border p-5 shadow-card",
        theme.surface
      )}
    >
      <header className="mb-2 flex items-center gap-2">
        <h3 className="text-lg font-bold tracking-tight text-slate-900">{t(title)}</h3>
        {unit && (
          <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", theme.chip)}>
            {t(unit)}
          </span>
        )}
      </header>
      {children}
    </section>
  );
}

/** Ring diameter for a donut that must also leave room for its legend. */
function ring(size: FitSize, layout: "side" | "stacked", names: string[], max = 340): number {
  if (layout === "side") {
    return Math.max(140, Math.min(size.h - 8, Math.round(size.w * 0.46), 560));
  }
  // A long name takes a second legend line.
  const perLine = Math.floor((size.w - 130) / 8);
  const rows = names.length + names.filter((name) => name.length > perLine).length;
  return Math.max(140, Math.min(size.w - 16, size.h - rows * 37 - 24, max));
}

const stackedMin = (items: number) => 300 + items * 37 + 24;

export function Donut({
  ctx,
  data,
  items = data.length,
  ...props
}: {
  ctx: Pick<SlideContext, "wide" | "stage">;
  data: { name: string; count: number; percentage?: number; color?: string; id?: string }[];
  items?: number;
  centerLabel: string;
  centerValue?: string | number;
  unit: string;
  forceStacked?: boolean;
  /** Largest ring diameter in the stacked layout. */
  maxRing?: number;
}) {
  const { forceStacked, maxRing, ...rest } = props;
  // A portrait stage stacks wide, low cards, so the legend always goes beside the ring there.
  const portrait = ctx.stage && !ctx.wide;
  const layout = portrait || (ctx.wide && !forceStacked) ? "side" : "stacked";
  return (
    <Fit minHeight={portrait ? 150 : layout === "stacked" ? stackedMin(items) : 260}>
      {(size) => (
        <DoughnutChart
          data={data}
          layout={layout}
          variant="presentation"
          height={portrait ? Math.max(120, Math.min(size.h - 8, 260)) : ring(size, layout, data.map((item) => item.name), maxRing)}
          {...rest}
        />
      )}
    </Fit>
  );
}
