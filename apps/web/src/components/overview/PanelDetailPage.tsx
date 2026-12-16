"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, BedDouble, Building2 } from "lucide-react";
import { BuildingCapacityChart } from "@/components/charts/BuildingCapacityChart";
import { StackedBarChart } from "@/components/charts/StackedBarChart";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { FacultyListCard } from "@/components/dashboard/FacultyListCard";
import { usePeriodParam } from "@/components/kpi/usePeriodParam";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { usePanelHome } from "@/features/dashboard/hooks/usePanelHome";
import { PANEL_CARDS, panelValues } from "@/features/dashboard/panelCards";
import { allocate } from "@/features/kpi/allocate";
import { useT } from "@/i18n/LanguageProvider";
import { localizeDataset } from "@/i18n/localizeDataset";
import { formatNumber } from "@/lib/formatters";

/** Sample buildings and dormitories, brought to the panel's seat and bed totals. */
function InfrastructureCharts({ seats, beds }: { seats?: number; beds?: number }) {
  const t = useT();
  const { buildings, dormitories } = localizeDataset(getDatasetByPeriod("2024-2025"), t).infrastructure;

  const capacity = seats === undefined ? [] : allocate(seats, buildings.map((b) => b.capacity));
  const places = beds === undefined ? [] : allocate(beds, dormitories.map((d) => d.totalCapacity));
  const fittedBuildings = buildings.map((b, i) => ({
    ...b,
    capacity: capacity[i] ?? b.capacity,
    occupancy: Math.round(((capacity[i] ?? b.capacity) * b.occupancy) / b.capacity),
  }));
  const fittedDormitories = dormitories.map((d, i) => {
    const total = places[i] ?? d.totalCapacity;
    const occupied = Math.round((total * d.occupiedSpots) / d.totalCapacity);
    return { ...d, totalCapacity: total, occupiedSpots: occupied, vacantSpots: total - occupied };
  });

  return (
    <>
      <p className="text-xs text-slate-600">{t("Binolar va yotoqxonalar kesimidagi taqsimot namunaviy.")}</p>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <ChartCard icon={Building2} accent="green" title={t("Universitet binolari va sig'imi")} unit={t("o'rin")}>
          <BuildingCapacityChart data={fittedBuildings} unit={t("o'rin")} height={270} />
        </ChartCard>
        <ChartCard icon={BedDouble} accent="green" title={t("Yotoqxona sig'imi (Band va bo'sh o'rinlar)")} unit={t("o'rin")}>
          <StackedBarChart data={fittedDormitories} unit={t("o'rin")} height={270} />
        </ChartCard>
      </div>
    </>
  );
}

/**
 * Own page of a headline card of the statistics panel: the card's figures, then what belongs to
 * them. The panel only holds the current year, so earlier years have no figures here.
 */
export function PanelDetailPage({ id }: { id: "infrastructure" | "university" }) {
  const t = useT();
  const [period, setPeriod] = usePeriodParam();
  const { data, isLoading } = usePanelHome();
  const card = PANEL_CARDS.find((item) => item.id === id)!;
  const title = t(card.title);
  const current = period === "2024-2025";
  const v = data && current ? panelValues(data) : undefined;
  const value = v ? card.value(v) : null;
  const facts = v ? card.facts.filter((f) => typeof v[f.key] === "number") : [];
  const faculties = localizeDataset(getDatasetByPeriod(period), t).students.byFaculty;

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

        {v ? (
          <header className="rounded-2xl border border-slate-200/90 bg-white/80 p-4 shadow-card">
            {value !== null && (
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-4xl font-extrabold tabular-nums text-slate-900">
                  {typeof value === "number" ? formatNumber(value) : value}
                </span>
                <span className="text-lg font-semibold text-slate-500">{t(card.unit)}</span>
              </p>
            )}
            <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {facts.map((f) => (
                <div key={f.key} className="rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-slate-200/70">
                  <dt className="text-xs font-medium text-slate-500">{t(f.label)}</dt>
                  <dd className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">
                    {formatNumber(v[f.key])}
                    {f.suffix ?? ""}
                  </dd>
                </div>
              ))}
            </dl>
          </header>
        ) : (
          !isLoading && (
            <p className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
              {current ? t("Ma'lumot mavjud emas") : t("Bu ko'rsatkichlar faqat joriy o'quv yili uchun mavjud.")}
            </p>
          )
        )}

        {id === "infrastructure" && v && <InfrastructureCharts seats={v["seats.total"]} beds={v["dorm.beds"]} />}
        {id === "university" && <FacultyListCard faculties={faculties} />}
      </div>
    </DashboardLayout>
  );
}
