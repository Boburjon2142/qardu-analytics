"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { ActivityChartCard } from "@/components/activity/ActivityChartCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { usePeriodParam, withPeriod } from "@/components/kpi/usePeriodParam";
import type { BuildActivityView } from "@/features/activity/types";
import { useT } from "@/i18n/LanguageProvider";

/** Own page behind a card's badge: the year month by month and the list of what it counts. */
export function PlanPage({
  path,
  buildView,
  back,
}: {
  path: string;
  buildView: BuildActivityView;
  back: { title: string; path: string };
}) {
  const t = useT();
  const [period, setPeriod] = usePeriodParam();
  const chart = buildView(period, t)
    .sections.flatMap((section) => section.charts)
    .find((item) => item.plan?.path === path);
  const plan = chart?.plan;
  if (!plan) return null;
  const title = t(plan.title);
  const total = plan.months.reduce((sum, month) => sum + month.count, 0);

  return (
    <DashboardLayout title={title} breadcrumb={title} isSampleData period={period} onPeriodChange={setPeriod}>
      <div className="space-y-4 pb-6">
        <Link
          href={withPeriod(back.path, period)}
          className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t(back.title)}
        </Link>

        <ActivityChartCard
          chart={{
            type: "bars",
            // Monthly events add up to a year's figure; running clubs do not.
            title: plan.addsUp ? `${t(plan.chartTitle)}: ${total}` : t(plan.chartTitle),
            unit: "ta",
            accent: chart.accent,
            color: chart.color ?? "#3E5BA1",
            showValues: true,
            keepOrder: true,
            items: plan.months.map((month) => ({ ...month, name: t(month.name) })),
          }}
        />

        <section aria-label={t(plan.listTitle)} className="rounded-2xl border border-slate-200 bg-white shadow-card">
          <h2 className="border-b border-slate-100 px-4 py-3 text-base font-bold text-slate-900">
            {t(plan.listTitle)}
          </h2>
          <ul className="divide-y divide-slate-100">
            {plan.rows.map((row) => (
              <li key={row.name} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
                <CalendarDays className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900">{t(row.name)}</span>
                  <span className="block text-xs text-slate-500">{t(row.note)}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-700">{t(row.meta)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </DashboardLayout>
  );
}
