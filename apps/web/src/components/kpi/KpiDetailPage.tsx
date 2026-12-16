"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ActivityChartCard } from "@/components/activity/ActivityChartCard";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { FacultyTeachersCard } from "./FacultyTeachersCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { KPI_CARDS } from "@/features/dashboard/kpiCards";
import { HeadlineTrend } from "@/components/overview/HeadlineTrend";
import { tileTrends } from "@/features/activity/cardTrends";
import { buildHeadlineTrends, headlineNote } from "@/features/overview/view";
import { buildKpiTiles } from "@/features/kpi/tiles";
import { buildKpiSections, type KpiPageId } from "@/features/kpi/view";
import { usePanelHome } from "@/features/dashboard/hooks/usePanelHome";
import { panelOrg } from "@/features/kpi/orgFigures";
import { panelStaff } from "@/features/kpi/staffFigures";
import { panelStudents } from "@/features/kpi/studentFigures";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { KpiTableCard } from "./KpiTableCard";
import { usePeriodParam, withPeriod } from "./usePeriodParam";

/**
 * Detail page of one headline card of the university page: the figure again at the top, then
 * breakdowns that the university page itself does not show.
 */
export function KpiDetailPage({ id }: { id: KpiPageId }) {
  const t = useT();
  const [period, setPeriod] = usePeriodParam();
  const home = usePanelHome().data;
  const panel = useMemo(
    () => (id === "students" ? panelStudents(period, home?.values) : undefined),
    [id, period, home]
  );
  const org = useMemo(
    () => (id === "faculties" ? panelOrg(period, home?.values) : undefined),
    [id, period, home]
  );
  const staff = useMemo(
    () => (id === "teachers" ? panelStaff(period, home?.values) : undefined),
    [id, period, home]
  );
  const tiles = useMemo(() => buildKpiTiles(id, period, t, panel, staff, org), [id, period, t, panel, staff, org]);
  const card = KPI_CARDS.find((item) => item.id === id);
  const trends = useMemo(
    () => tileTrends(id, card?.accent ?? "blue", period, t, panel, staff, org),
    [id, card, period, t, panel, staff, org]
  );
  const sections = useMemo(() => buildKpiSections(id, period, t, panel, staff, org), [id, period, t, panel, staff, org]);
  if (!card) return null;

  const value = panel?.total ?? staff?.total ?? getDatasetByPeriod(period).kpi[card.valueKey];
  const headline = buildHeadlineTrends(period, t, panel?.total, staff?.total)[card.id];
  const title = t(card.title);
  const women = staff?.extra?.["women.total"];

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

        <header className="relative rounded-2xl border border-slate-200/90 bg-white/80 p-4 shadow-card">
          <div className="absolute right-3 top-3">
            <HeadlineTrend chart={headline} />
          </div>
          <p className="flex min-h-[52px] flex-wrap items-center gap-x-3 gap-y-1 pr-24">
            <span className="text-5xl font-extrabold leading-none tabular-nums text-slate-900">{formatNumber(value)}</span>
            <span className="flex flex-col gap-0.5 leading-none">
              <span className="text-lg font-semibold text-slate-500">{t(card.unit)}</span>
              <span className="text-lg font-bold text-slate-800">{title}</span>
            </span>
            <span className="rounded bg-[#EDF5F2] px-1.5 py-0.5 text-xs font-semibold text-[#2F7561]">
              {staff
                ? t("Ilmiy salohiyat: {value}%", { value: Math.round(((staff.dsc + staff.phd) / staff.total) * 100) })
                : headlineNote(card, period, t)}
            </span>
            {women !== undefined && (
              <span className="rounded bg-[#EDF5F2] px-1.5 py-0.5 text-xs font-semibold text-[#2F7561]">
                {t("Ayol professor-o'qituvchilar: {value}", { value: `~${formatNumber(women)}` })}
              </span>
            )}
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {tiles.map((tile) => (
              <div key={tile.slug} className="relative">
              <Link
                href={withPeriod(`/korsatkichlar/${card.slug}/${tile.slug}`, period)}
                aria-label={`${tile.title}: ${formatNumber(tile.value)} ${tile.unit}. ${t("Batafsil ma'lumot")}`}
                className="group block h-full rounded-xl bg-slate-50 px-4 py-2.5 text-left ring-1 ring-slate-200/70 transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-cardHover hover:ring-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="block pr-24 text-xs font-medium text-slate-500">{tile.title}</span>
                <span className="mt-0.5 block text-lg font-bold tabular-nums text-slate-900">
                  {formatNumber(tile.value)} <span className="text-sm font-semibold text-slate-500">{tile.unit}</span>
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  {t("Batafsil")}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
              <div className="absolute right-2 top-2">
                <HeadlineTrend chart={trends[tile.slug]} />
              </div>
              </div>
            ))}
          </div>
        </header>

        {sections.map((section) => (
          <DashboardSection key={section.title} title={t(section.title)}>
            <div className="space-y-3">
              {section.table && <KpiTableCard table={section.table} />}
              {section.charts.length > 0 && (
                <div
                  className={cn(
                    "grid grid-cols-1 gap-3",
                    section.columns === 3 ? "md:grid-cols-3" : "lg:grid-cols-2"
                  )}
                >
                  {section.charts.map((chart, index) => (
                    <div
                      key={chart.title}
                      className={
                        !section.columns && section.charts.length % 2 === 1 && index === section.charts.length - 1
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

        {id === "teachers" && <FacultyTeachersCard period={period} panel={staff} />}
      </div>
    </DashboardLayout>
  );
}
