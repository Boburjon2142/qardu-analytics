"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ActivityChartCard } from "@/components/activity/ActivityChartCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { HeadlineTrend } from "@/components/overview/HeadlineTrend";
import { usePeriodParam, withPeriod } from "@/components/kpi/usePeriodParam";
import { cardTrends } from "@/features/activity/cardTrends";
import { buildEducationView } from "@/features/education/summary";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/** Own page of one headline card of the academic activity page: its figure and every chart behind it. */
export function EducationCardPage({ id }: { id: string }) {
  const t = useT();
  const [period, setPeriod] = usePeriodParam();
  const view = useMemo(() => buildEducationView(period, t), [period, t]);
  const trends = useMemo(() => cardTrends(buildEducationView, period), [period]);
  // Cards and sections share one order (see ActivityView).
  const index = view.cards.findIndex((card) => card.id === id);
  const card = view.cards[index];
  if (!card) return null;
  const charts = view.sections[index].charts;

  return (
    <DashboardLayout title={card.title} breadcrumb={card.title} isSampleData period={period} onPeriodChange={setPeriod}>
      <div className="space-y-4 pb-6">
        <Link
          href={withPeriod("/oquv-faoliyati", period)}
          className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("O'quv faoliyati")}
        </Link>

        <header className="relative rounded-2xl border border-slate-200/90 bg-white/80 p-4 shadow-card">
          <div className="absolute right-3 top-3">
            <HeadlineTrend chart={trends[card.id]} />
          </div>
          <div className="min-h-[52px] pr-24">
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-4xl font-extrabold tabular-nums text-slate-900">{formatNumber(card.value)}</span>
              <span className="text-lg font-semibold text-slate-500">{card.unit}</span>
            </p>
            <p className="mt-1 text-xs font-semibold text-[#2F7561]">{card.note}</p>
          </div>
          <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 border-t border-slate-100 pt-3">
            {card.subMetrics.map((metric) => (
              <div key={metric.label}>
                <dt className="text-[11px] font-medium text-slate-500">{metric.label}</dt>
                <dd className="text-sm font-bold tabular-nums text-slate-900">{metric.value}</dd>
              </div>
            ))}
          </dl>
        </header>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {charts.map((chart, i) => (
            <div
              key={chart.title}
              // A chart left alone on its row takes the whole width.
              className={cn("[&>*]:h-full", charts.length % 2 === 1 && i === charts.length - 1 && "lg:col-span-2")}
            >
              <ActivityChartCard chart={chart} donutLayout="stacked" />
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
