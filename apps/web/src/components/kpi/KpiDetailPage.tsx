"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ActivityChartCard } from "@/components/activity/ActivityChartCard";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { KPI_CARDS } from "@/features/dashboard/kpiCards";
import { buildKpiSections, type KpiPageId } from "@/features/kpi/view";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import { KpiTableCard } from "./KpiTableCard";

/**
 * Detail page of one headline card of the university page: the figure again at the top, then
 * breakdowns that the university page itself does not show.
 */
export function KpiDetailPage({ id }: { id: KpiPageId }) {
  const t = useT();
  const [period, setPeriod] = useState<ReportingPeriod>("2024-2025");
  const card = KPI_CARDS.find((item) => item.id === id);
  const sections = useMemo(() => buildKpiSections(id, period, t), [id, period, t]);
  if (!card) return null;

  const value = getDatasetByPeriod(period).kpi[card.valueKey];
  const title = t(card.title);

  return (
    <DashboardLayout title={title} breadcrumb={title} isSampleData period={period} onPeriodChange={setPeriod}>
      <div className="space-y-4 pb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("Universitet statistikasi")}
        </Link>

        <header className="rounded-2xl border border-slate-200/90 bg-white/80 p-4 shadow-card">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-4xl font-extrabold tabular-nums text-slate-900">{formatNumber(value)}</span>
            <span className="text-lg font-semibold text-slate-500">{t(card.unit)}</span>
            <span className="rounded bg-[#EDF5F2] px-1.5 py-0.5 text-xs font-semibold text-[#2F7561]">
              {t(card.trendText)}
            </span>
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {card.subMetrics.map((metric) => (
              <div key={metric.label} className="rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-slate-200/70">
                <dt className="text-xs font-medium text-slate-500">{t(metric.label)}</dt>
                <dd className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">{t(metric.value)}</dd>
              </div>
            ))}
          </dl>
        </header>

        {sections.map((section) => (
          <DashboardSection key={section.title} title={t(section.title)}>
            <div className="space-y-3">
              {section.table && <KpiTableCard table={section.table} />}
              {section.charts.length > 0 && (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {section.charts.map((chart, index) => (
                    <div
                      key={chart.title}
                      className={
                        section.charts.length % 2 === 1 && index === section.charts.length - 1
                          ? "lg:col-span-2"
                          : undefined
                      }
                    >
                      <ActivityChartCard chart={chart} donutLayout="stacked" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DashboardSection>
        ))}
      </div>
    </DashboardLayout>
  );
}
