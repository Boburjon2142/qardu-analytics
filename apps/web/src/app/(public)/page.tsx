"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import { VerticalBarChart } from "@/components/charts/VerticalBarChart";
import { HorizontalBarChart } from "@/components/charts/HorizontalBarChart";
import { BuildingCapacityChart } from "@/components/charts/BuildingCapacityChart";
import { StackedBarChart } from "@/components/charts/StackedBarChart";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { USES_SAMPLE_DATA } from "@/features/dashboard/services/dashboardRepository";
import { PrintReport } from "@/components/print/PrintReport";
import { usePrinting } from "@/components/print/usePrinting";
import { useT } from "@/i18n/LanguageProvider";
import { localizeDataset } from "@/i18n/localizeDataset";
import { formatPercentage } from "@/lib/formatters";
import { KPI_CARDS, buildDormSupplySegments } from "@/features/dashboard/kpiCards";
import { REPORTING_PERIOD_OPTIONS } from "@/data/mocks/dashboard.mock";
import { enterFullscreen } from "@/components/presentation/fullscreen";
import { ActivityChartCard } from "@/components/activity/ActivityChartCard";
import { SectionSummaryCard } from "@/components/overview/SectionSummaryCard";
import { HeadlineTrend } from "@/components/overview/HeadlineTrend";
import {
  buildHeadlineTrends,
  buildOverviewCharts,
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
  const teachersAndResearch = data?.teachersAndResearch;

  const dormSupplyData = buildDormSupplySegments(students?.dormitorySupply).map((s) => ({
    ...s,
    name: t(s.name),
  }));

  const overview = useMemo(() => buildOverviewCharts(period, t), [period, t]);
  const trends = useMemo(() => buildHeadlineTrends(period, t), [period, t]);
  const sections = useMemo(() => buildSectionSummaries(period, t), [period, t]);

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
        {/* 7.1. KPI CARDS */}
        <section aria-label={t("Asosiy ko'rsatkichlar")}>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
            {KPI_CARDS.map((card, index) => (
              <div
                key={card.id}
                className={
                  index === 2 ? "md:col-span-2 xl:col-span-1 [&>*]:h-full" : "[&>*]:h-full"
                }
              >
                <StatCard
                  title={t(card.title)}
                  unit={t(card.unit)}
                  value={kpi?.[card.valueKey] ?? 0}
                  icon={card.icon}
                  accentColor={card.accent}
                  // The students' growth is already shown by the corner chart.
                  trendText={card.trendText && t(card.trendText)}
                  corner={<HeadlineTrend chart={trends[card.id]} />}
                  subMetrics={card.subMetrics.map((m) => ({
                    label: t(m.label),
                    value: t(m.value),
                  }))}
                  isLoading={isLoading}
                  href={`/korsatkichlar/${card.slug}`}
                />
              </div>
            ))}
          </div>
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Chart 1: Talabalar fakultetlar kesimida */}
            <ChartCard
              accent="blue"
              className="lg:col-span-2"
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

            {/* Chart 2: Talabalar ta'lim darajasi kesimida */}
            <ChartCard
              accent="blue"
              title={t("Talabalar soni ta'lim darajasi kesimida")}
              unit={t("nafar")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <DoughnutChart
                data={students?.byLevel ?? []}
                layout="side"
                centerLabel={t("Jami talaba")}
                centerValue={kpi?.totalStudents}
                unit={t("nafar")}
                height={200}
              />
            </ChartCard>

            {/* Chart 3: Yotoqxona bilan ta'minlanganlik */}
            <ChartCard
              accent="blue"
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

        {/* 7.3. TALABALAR — BAR CHARTS */}
        <DashboardSection
          title={t("Ta'lim shakllari va kurslar tahlili")}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Chart 4: Ta'lim turi kesimida */}
            <ChartCard
              accent="blue"
              title={t("Ta'lim turi kesimida")}
              unit={t("nafar")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <VerticalBarChart
                data={students?.byType ?? []}
                unit={t("nafar")}
                barColor="#3E5BA1"
                height={250}
              />
            </ChartCard>

            {/* Chart 5: Kurslar kesimida */}
            <ChartCard
              accent="blue"
              title={t("Kurslar kesimida")}
              unit={t("nafar")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <VerticalBarChart
                data={students?.byCourse ?? []}
                unit={t("nafar")}
                barColor="#5C61A2"
                height={250}
              />
            </ChartCard>
          </div>
        </DashboardSection>

        <DashboardSection title={t("Talabalar portreti")}>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {overview.portrait.map((chart) => (
              <ActivityChartCard key={chart.title} chart={chart} donutLayout="stacked" />
            ))}
          </div>
        </DashboardSection>

        <DashboardSection title={t("Talabalar geografiyasi")}>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {overview.geography.map((chart) => (
              <ActivityChartCard key={chart.title} chart={chart} donutLayout="stacked" />
            ))}
          </div>
        </DashboardSection>

        {/* 7.4. INFRATUZILMA */}
        <DashboardSection
          title={t("Infratuzilma va moddiy-texnik baza")}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Chart 6: Universitet binolari va sig'imi */}
            <ChartCard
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
            <ChartCard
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

        {/* 7.5. O'QITUVCHILAR VA ILMIY FAOLIYAT */}
        <DashboardSection
          title={t("O'qituvchilar va ilmiy salohiyat")}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {/* Chart 8: Ilmiy unvonlar */}
            <ChartCard
              accent="indigo"
              title={t("Ilmiy unvonlar")}
              unit={t("nafar")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <DoughnutChart
                data={teachersAndResearch?.byTitle ?? []}
                centerLabel={t("Jami o'qituvchi")}
                centerValue={kpi?.totalTeachers}
                unit={t("nafar")}
                height={240}
              />
            </ChartCard>

            {/* Chart 9: Ilmiy darajalar */}
            <ChartCard
              accent="indigo"
              title={t("Ilmiy darajalar")}
              unit={t("nafar")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <DoughnutChart
                data={teachersAndResearch?.byDegree ?? []}
                centerLabel={t("Jami o'qituvchi")}
                centerValue={kpi?.totalTeachers}
                unit={t("nafar")}
                height={240}
              />
            </ChartCard>

            {/* Chart 10: Ilmiy nashrlar */}
            <ChartCard
              accent="indigo"
              title={t("Ilmiy nashrlar")}
              unit={t("ta")}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
            >
              <DoughnutChart
                data={
                  teachersAndResearch?.publications.map((item) => ({
                    ...item,
                    name: item.category,
                  })) ?? []
                }
                centerLabel={t("Jami nashrlar")}
                centerValue={teachersAndResearch?.publications.reduce(
                  (acc, curr) => acc + curr.count,
                  0
                )}
                unit={t("ta")}
                height={240}
              />
            </ChartCard>
          </div>
        </DashboardSection>

        {/* 7.6. O'QITUVCHILAR FAKULTETLAR KESIMIDA */}
        <DashboardSection
          title={t("O'qituvchilar fakultetlar kesimida")}
        >
          <ChartCard
              accent="indigo"
            title={t("O'qituvchilar soni fakultetlar bo'yicha")}
            unit={t("nafar")}
            isLoading={isLoading}
            isError={isError}
            onRetry={refetch}
          >
            <HorizontalBarChart
              data={
                teachersAndResearch?.byFaculty.map((item) => ({
                  id: item.id,
                  name: item.facultyName,
                  count: item.teacherCount,
                  dscCount: item.dscCount,
                  phdCount: item.phdCount,
                })) ?? []
              }
              unit={t("nafar")}
              barColor="#5C61A2"
              allowSorting={true}
              minHeight={450}
            />
          </ChartCard>
        </DashboardSection>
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
