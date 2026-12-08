"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ActivityChartCard } from "@/components/activity/ActivityChartCard";
import { HeadlineTrend } from "@/components/overview/HeadlineTrend";
import { tileTrends } from "@/features/activity/cardTrends";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { KPI_CARDS } from "@/features/dashboard/kpiCards";
import { buildKpiTiles } from "@/features/kpi/tiles";
import type { KpiPageId } from "@/features/kpi/view";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import { usePeriodParam, withPeriod } from "./usePeriodParam";

/** Own page of one tile (e.g. bachelor's students): the figure and the breakdowns behind it. */
export function KpiTilePage({ id, slug }: { id: KpiPageId; slug: string }) {
  const t = useT();
  const [period, setPeriod] = usePeriodParam();
  const card = KPI_CARDS.find((item) => item.id === id);
  const tile = useMemo(() => buildKpiTiles(id, period, t).find((item) => item.slug === slug), [id, slug, period, t]);
  const trends = useMemo(
    () => tileTrends(id, card?.accent ?? "blue", period, t),
    [id, card, period, t]
  );
  if (!card || !tile) return null;

  return (
    <DashboardLayout title={tile.title} breadcrumb={tile.title} isSampleData period={period} onPeriodChange={setPeriod}>
      <div className="space-y-4 pb-6">
        <Link
          href={withPeriod(`/korsatkichlar/${card.slug}`, period)}
          className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t(card.title)}
        </Link>

        <header className="relative rounded-2xl border border-slate-200/90 bg-white/80 p-4 shadow-card">
          <div className="absolute right-3 top-3">
            <HeadlineTrend chart={trends[slug]} />
          </div>
          <p className="flex min-h-[52px] flex-wrap items-baseline gap-x-3 gap-y-1 pr-24">
            <span className="text-4xl font-extrabold tabular-nums text-slate-900">{formatNumber(tile.value)}</span>
            <span className="text-lg font-semibold text-slate-500">{tile.unit}</span>
          </p>
        </header>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {tile.charts.map((chart) => (
            <ActivityChartCard key={chart.title} chart={chart} donutLayout="stacked" />
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
