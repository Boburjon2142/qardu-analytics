"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { FactCards } from "@/components/dashboard/FactsCard";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatDetailDialog } from "@/components/dashboard/StatDetailDialog";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { enterFullscreen } from "@/components/presentation/fullscreen";
import type { PresentationMode as Presentation } from "@/components/presentation/PresentationMode";
import { usePrinting } from "@/components/print/usePrinting";
import { REPORTING_PERIOD_OPTIONS } from "@/data/mocks/dashboard.mock";
import {
  type ActivityView,
  type BuildActivityView,
} from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { factTrends, type FactGroup } from "@/features/overview/facts";
import { useT } from "@/i18n/LanguageProvider";
import { HeadlineTrend } from "@/components/overview/HeadlineTrend";
import { cardTrends } from "@/features/activity/cardTrends";
import { isYearSeries } from "@/features/activity/types";
import { cn } from "@/lib/utils";
import { ActivityChartCard } from "./ActivityChartCard";
import { ActivityPrintReport } from "./ActivityPrintReport";
import { buildActivitySlides } from "./activitySlides";

// Loaded on demand: the slideshow is only needed after the button is pressed.
const PresentationMode = dynamic(
  () => import("@/components/presentation/PresentationMode").then((m) => m.PresentationMode),
  { ssr: false }
) as typeof Presentation<ActivityView>;

/**
 * Public page of one activity area: KPI cards and chart sections over synthetic sample data,
 * with its own paper version.
 */
export function ActivityPage({
  title,
  buildView,
  buildFacts,
  children,
}: {
  title: string;
  buildView: BuildActivityView;
  /** Plain figures of this area: cards under the charts, also on a slide and on paper. */
  buildFacts?: (period: ReportingPeriod) => FactGroup;
  /** Extra blocks of this page, under its charts. */
  children?: React.ReactNode;
}) {
  const t = useT();
  const [period, setPeriod] = useState<ReportingPeriod>("2024-2025");
  const view = useMemo(() => buildView(period, t), [buildView, period, t]);
  const trends = useMemo(() => cardTrends(buildView, period), [buildView, period]);
  // Year-by-year and month-by-month charts are not repeated on the page: the cards carry them,
  // and the cards' details, the slideshow and the printed report still show every chart.
  const shown = (sections: ActivityView["sections"]) =>
    sections
      .flatMap((section) => section.charts)
      .filter((chart) => !isYearSeries(chart.items) && chart.title !== "Davomat: oylar");
  const groups = [
    { title, charts: shown(view.sections.slice(0, view.cards.length)) },
    ...view.sections.slice(view.cards.length).map((section) => ({ title: section.title, charts: shown([section]) })),
  ];
  const facts = useMemo(() => buildFacts?.(period), [buildFacts, period]);
  const printing = usePrinting();
  const [presenting, setPresenting] = useState(false);
  const [openCard, setOpenCard] = useState<number | null>(null);
  const slides = useMemo(() => buildActivitySlides(view, facts), [view, facts]);
  const handlePresent = () => {
    void enterFullscreen(); // must start inside the click (user gesture)
    setPresenting(true);
  };
  const periodLabel = t(REPORTING_PERIOD_OPTIONS.find((o) => o.id === period)?.label ?? period);

  return (
    <>
      <div className={printing ? "print:hidden" : undefined}>
        <DashboardLayout
          title={title}
          breadcrumb={title}
          isSampleData
          period={period}
          onPeriodChange={setPeriod}
          onPresent={handlePresent}
        >
          <div className="space-y-4 pb-6">
            <section aria-label={t("Asosiy ko'rsatkichlar")}>
              <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 2xl:grid-cols-4">
                {view.cards.map((card, index) => (
                  <div key={card.id} className="[&>*]:h-full">
                    <StatCard
                      title={card.title}
                      value={card.value}
                      unit={card.unit}
                      icon={card.icon}
                      accentColor={card.accent}
                      trendText={card.note}
                      subMetrics={card.subMetrics}
                      onOpen={() => setOpenCard(index)}
                      corner={<HeadlineTrend chart={trends[card.id]} />}
                    />
                  </div>
                ))}
              </div>
            </section>

            {groups.map((group) => (
              <DashboardSection key={group.title} title={t(group.title)}>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {group.charts.map((chart, index) => (
                    <div
                      key={chart.title}
                      // A chart left alone on its row takes the whole width.
                      className={cn(
                        "[&>*]:h-full",
                        group.charts.length % 2 === 1 && index === group.charts.length - 1 && "lg:col-span-2"
                      )}
                    >
                      <ActivityChartCard chart={chart} />
                    </div>
                  ))}
                </div>
              </DashboardSection>
            ))}
            {facts && <FactCards group={facts} trends={factTrends(period, t)} />}
            {children}
          </div>
          {openCard !== null && view.cards[openCard] && (
            <StatDetailDialog
              detail={{
                ...view.cards[openCard],
                // Cards and sections share one order (see ActivityView).
                charts: view.sections[openCard]?.charts ?? [],
              }}
              onClose={() => setOpenCard(null)}
            />
          )}
          {presenting && (
            <PresentationMode
              data={view}
              slides={slides}
              isSampleData
              periodLabel={periodLabel}
              onClose={() => setPresenting(false)}
            />
          )}
        </DashboardLayout>
      </div>
      {printing && <ActivityPrintReport title={title} view={view} facts={facts} periodLabel={periodLabel} />}
    </>
  );
}
