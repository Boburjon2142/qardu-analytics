"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Award, BedDouble, Building2, FlaskConical, GraduationCap, Library, Medal, Users } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { FacultyListCard } from "@/components/dashboard/FacultyListCard";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import { BuildingCapacityChart } from "@/components/charts/BuildingCapacityChart";
import { StackedBarChart } from "@/components/charts/StackedBarChart";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { USES_SAMPLE_DATA } from "@/features/dashboard/services/dashboardRepository";
import { PrintReport } from "@/components/print/PrintReport";
import { usePrinting } from "@/components/print/usePrinting";
import { usePanelHome } from "@/features/dashboard/hooks/usePanelHome";
import { panelResearch } from "@/features/research/panel";
import { researchViewWith } from "@/features/research/view";
import { useT } from "@/i18n/LanguageProvider";
import { localizeDataset } from "@/i18n/localizeDataset";
import { formatNumber, formatPercentage } from "@/lib/formatters";
import { ManagementStructure } from "@/components/overview/ManagementStructure";
import { PanelIndicatorCards } from "@/components/overview/PanelIndicatorCards";
import { WelcomeBanner } from "@/components/overview/WelcomeBanner";
import {
  LABORATORY_COLORS,
  LIBRARY_CHARTS,
  LIBRARY_COLORS,
  buildUniversityFacts,
  factTrends,
  libraryBreakdown,
} from "@/features/overview/facts";
import { KPI_CARDS, buildDormSupplySegments, buildTeachersByFaculty } from "@/features/dashboard/kpiCards";
import { REPORTING_PERIOD_OPTIONS } from "@/data/mocks/dashboard.mock";
import { enterFullscreen } from "@/components/presentation/fullscreen";
import { SectionSummaryCard } from "@/components/overview/SectionSummaryCard";
import { HeadlineTrend } from "@/components/overview/HeadlineTrend";
import {
  buildHeadlineTrends,
  buildSectionSummaries,
} from "@/features/overview/view";

// Loaded on demand: the slideshow is only needed after the button is pressed.
const PresentationMode = dynamic(
  () => import("@/components/presentation/PresentationMode").then((m) => m.PresentationMode),
  { ssr: false }
);

export default function DashboardPage() {
  const {
    period,
    setPeriod,
    data: rawData,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useDashboardData("2024-2025");

  const t = useT();
  const data = useMemo(() => rawData && localizeDataset(rawData, t), [rawData, t]);
  const [presenting, setPresenting] = useState(false);
  const printing = usePrinting();
  const handlePresent = () => {
    void enterFullscreen(); // must start inside the click (user gesture)
    setPresenting(true);
  };
  const periodLabel = t(REPORTING_PERIOD_OPTIONS.find((o) => o.id === period)?.label ?? period);

  // Safe fallback data while loading or in error state
  const kpi = data?.kpi;
  const students = data?.students;
  const infrastructure = data?.infrastructure;
  const facts = buildUniversityFacts(data, formatNumber);
  const laboratoryTotal = facts.laboratories.items.reduce((sum, item) => sum + (item.amount ?? 0), 0);

  const dormSupplyData = buildDormSupplySegments(students?.dormitorySupply).map((s) => ({
    ...s,
    name: t(s.name),
  }));

  const trends = useMemo(
    () => buildHeadlineTrends(period, t, kpi?.totalStudents, kpi?.totalTeachers),
    [period, t, kpi?.totalStudents, kpi?.totalTeachers]
  );
  const panelValues = usePanelHome().data?.values;
  const sections = useMemo(
    () => buildSectionSummaries(period, t, { research: researchViewWith(panelResearch(period, panelValues)) }),
    [period, t, panelValues]
  );
  const factSeries = useMemo(() => factTrends(period, t), [period, t]);

  // On paper the report replaces the screen layout; without data the page prints as it is.
  const showReport = printing && !!data;

  return (
    <>
    <div className={showReport ? "print:hidden" : undefined}>
    <DashboardLayout
      period={period}
      onPeriodChange={setPeriod}
      lastUpdated={kpi?.lastUpdated}
      isRefreshing={isRefetching}
      onRefresh={refetch}
      onPresent={handlePresent}
      presentDisabled={!data}
    >
      <div className="space-y-4 pb-6">
        <WelcomeBanner />

        {/* 7.1. KPI CARDS */}
        <section aria-label={t("Asosiy ko'rsatkichlar")}>
          {/* Wide screens: the headline cards form a column on the right, the structure sits left of it. */}
          {/* On wide screens this block fills the first screen: what follows is reached by scrolling.
              278px is the sample-data notice, the header, the page padding and the greeting above it. */}
          <div className="grid grid-cols-1 gap-3 xl:min-h-[calc(100dvh-278px)] xl:grid-cols-3 xl:gap-4">
          <div className="grid grid-cols-1 content-start gap-3 md:grid-cols-2 xl:grid-cols-1 xl:grid-rows-[auto_auto_1fr] xl:content-stretch xl:gap-2">
            {/* The faculty count is not repeated here: the list of faculties below shows it. */}
            {KPI_CARDS.filter((card) => card.id !== "faculties").map((card) => (
              <div key={card.id} className="[&>*]:h-full">
                <StatCard
                  title={t(card.title)}
                  unit={t(card.unit)}
                  value={kpi?.[card.valueKey] ?? 0}
                  icon={card.icon}
                  accentColor={card.accent}
                  // The students' growth is already shown by the corner chart.
                  trendText={(data?.kpiDetails?.[card.id]?.trendText ?? card.trendText) && t(data?.kpiDetails?.[card.id]?.trendText ?? card.trendText ?? "")}
                  corner={<HeadlineTrend chart={trends[card.id]} dense wide />}
                  wideCorner
                  dense
                  subMetrics={(data?.kpiDetails?.[card.id]?.subMetrics ?? card.subMetrics).map((m) => ({
                    label: t(m.label),
                    value: t(m.value),
                  }))}
                  isLoading={isLoading}
                />
              </div>
            ))}
            <div className="md:col-span-2 xl:col-span-1 [&>*]:h-full">
              <FacultyListCard
                faculties={students?.byFaculty ?? []}
                isLoading={isLoading}
                isError={isError}
                onRetry={refetch}
              />
            </div>
          </div>
          <ManagementStructure className="xl:order-first xl:col-span-2" />
          </div>
        </section>

        <section aria-label={t("Universitet ko'rsatkichlari")}>
          <h2 className="mb-2 text-sm font-bold tracking-tight text-slate-900 sm:text-base">
            {t("Universitet ko'rsatkichlari")}
          </h2>
          <PanelIndicatorCards />
        </section>

        <DashboardSection title={t("Bo'limlar bo'yicha qisqacha")}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
            {sections.map((section) => (
              <SectionSummaryCard key={section.id} section={section} />
            ))}
          </div>
        </DashboardSection>

        {/* 7.2. TALABALAR — 3 TA DOUGHNUT CHART */}
        <DashboardSection
          title={t("Talabalar kontingenti tuzilishi")}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
            {/* Chart 1: O'qituvchilar fakultetlar kesimida */}
            <ChartCard icon={Users}
              accent="indigo"
              title={t("O'qituvchilar soni fakultetlar kesimida")}
              unit={t("nafar")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <DoughnutChart
                data={buildTeachersByFaculty(students?.byFaculty ?? [], data?.teachersAndResearch.byFaculty ?? [])}
                layout="side"
                centerLabel={t("Jami o'qituvchi")}
                centerValue={kpi?.totalTeachers}
                unit={t("nafar")}
                height={200}
              />
            </ChartCard>

            {/* Chart 2: Talabalar fakultetlar kesimida */}
            <ChartCard icon={GraduationCap}
              accent="blue"
              title={t("Talabalar soni fakultetlar kesimida")}
              unit={t("nafar")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <DoughnutChart
                data={students?.byFaculty ?? []}
                layout="side"
                centerLabel={t("Jami talaba")}
                centerValue={kpi?.totalStudents}
                unit={t("nafar")}
                height={200}
              />
            </ChartCard>

            {/* Chart 3: Yotoqxona bilan ta'minlanganlik */}
            <ChartCard icon={BedDouble}
              accent="blue"
              className="lg:col-span-2 xl:col-span-1"
              title={t("Yotoqxona bilan ta'minlanganlik")}
              unit={t("nafar")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <DoughnutChart
                data={dormSupplyData}
                layout="side"
                centerLabel={t("Ta'minlanganlik")}
                centerValue={formatPercentage(students?.dormitorySupply?.providedRate)}
                unit={t("nafar")}
                height={200}
              />
            </ChartCard>
          </div>
        </DashboardSection>

        {/* 7.4. INFRATUZILMA */}
        <DashboardSection
          title={t("Infratuzilma va moddiy-texnik baza")}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Chart 6: Universitet binolari va sig'imi */}
            <ChartCard icon={Building2}
              accent="green"
              title={t("Universitet binolari va sig'imi")}
              unit={t("o'rin")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <BuildingCapacityChart
                data={infrastructure?.buildings ?? []}
                unit={t("o'rin")}
                height={270}
              />
            </ChartCard>

            {/* Chart 7: Yotoqxona sig'imi */}
            <ChartCard icon={BedDouble}
              accent="green"
              title={t("Yotoqxona sig'imi (Band va bo'sh o'rinlar)")}
              unit={t("o'rin")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <StackedBarChart
                data={infrastructure?.dormitories ?? []}
                unit={t("o'rin")}
                height={270}
              />
            </ChartCard>
          </div>
        </DashboardSection>

        <section aria-label={t("Laboratoriyalar va ilmiy salohiyat")}>
          <h2 className="mb-2 text-sm font-bold tracking-tight text-slate-900 sm:text-base">
            {t("Laboratoriyalar va ilmiy salohiyat")}
          </h2>
          {/* Degrees and titles are two rings: a professor or associate professor also holds a degree. */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
            <ChartCard icon={FlaskConical} accent="green" title={t("Laboratoriyalar turlari bo'yicha")} unit={t("ta")}>
              <DoughnutChart
                data={facts.laboratories.items.map((item) => ({
                  id: item.label,
                  name: t(item.label),
                  count: item.amount ?? 0,
                  percentage: Number((((item.amount ?? 0) / laboratoryTotal) * 100).toFixed(1)),
                }))}
                // The default blue and indigo are hard to tell apart.
                colors={LABORATORY_COLORS}
                layout="side"
                centerLabel={t("Jami")}
                centerValue={laboratoryTotal}
                unit={t("ta")}
                height={220}
              />
            </ChartCard>
            <ChartCard icon={Award} accent="indigo" title={t("Ilmiy darajalar")} unit={t("nafar")}>
              <DoughnutChart
                data={data?.teachersAndResearch.byDegree ?? []}
                layout="side"
                centerLabel={t("Ilmiy salohiyat")}
                centerValue={facts.science.items[0].value ? `${facts.science.items[0].value}%` : "—"}
                unit={t("nafar")}
                height={220}
              />
            </ChartCard>
            <ChartCard icon={Medal} accent="indigo" className="lg:col-span-2 xl:col-span-1" title={t("Ilmiy unvonlar")} unit={t("nafar")}>
              <DoughnutChart
                data={data?.teachersAndResearch.byTitle ?? []}
                layout="side"
                centerLabel={t("Jami o'qituvchi")}
                centerValue={kpi?.totalTeachers}
                unit={t("nafar")}
                height={220}
              />
            </ChartCard>
          </div>
        </section>
        <section aria-label={t(facts.library.title)}>
          <h2 className="mb-2 text-sm font-bold tracking-tight text-slate-900 sm:text-base">{t(facts.library.title)}</h2>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {LIBRARY_CHARTS.map((chart) => {
              const { total, items } = libraryBreakdown(chart.stock, period, t);
              return (
                <ChartCard
                  key={chart.stock}
                  icon={Library}
                  accent="indigo"
                  title={t(chart.title)}
                  unit={t(chart.unit)}
                  headerAction={<HeadlineTrend chart={factSeries[chart.trend]} />}
                >
                  <DoughnutChart
                    data={items}
                    colors={LIBRARY_COLORS}
                    layout="side"
                    centerLabel={t("Jami")}
                    centerValue={total}
                    unit={t(chart.unit)}
                    height={220}
                  />
                </ChartCard>
              );
            })}
          </div>
        </section>
      </div>
      {presenting && data && (
        <PresentationMode
          data={data}
          periodLabel={periodLabel}
          onClose={() => setPresenting(false)}
        />
      )}
    </DashboardLayout>
    </div>
    {showReport && (
      <PrintReport data={data} periodLabel={periodLabel} isSampleData={USES_SAMPLE_DATA} />
    )}
    </>
  );
}
