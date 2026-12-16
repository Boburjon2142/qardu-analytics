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
import { usePeriodParam, withPeriod } from "@/components/kpi/usePeriodParam";
import { REPORTING_PERIOD_OPTIONS } from "@/data/mocks/dashboard.mock";
import {
  type ActivityChart,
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

/** One grid cell per chart, except for those stacked under the one before. */
const toCells = (charts: ActivityChart[]) =>
  charts.reduce<ActivityChart[][]>((cells, chart) => {
    if (chart.stacked && cells.length > 0) cells[cells.length - 1].push(chart);
    else cells.push([chart]);
    return cells;
  }, []);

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
  sampleView,
  buildFacts,
  cardPages,
  children,
}: {
  title: string;
  buildView: BuildActivityView;
  /** The plain sample view, when `buildView` lays real totals over it (see `cardTrends`). */
  sampleView?: BuildActivityView;
  /** Cards lead to their own pages instead of opening a dialog. */
  cardPages?: { path: string; slugs: Record<string, string> };
  /** Plain figures of this area: cards under the charts, also on a slide and on paper. */
  buildFacts?: (period: ReportingPeriod) => FactGroup;
  /** Extra blocks of this page, under its charts. */
  children?: React.ReactNode;
}) {
  const t = useT();
  // In the address too, so the year is kept on the way to a card's page and back.
  const [period, setPeriod] = usePeriodParam();
  const view = useMemo(() => buildView(period, t), [buildView, period, t]);
  const trends = useMemo(() => cardTrends(buildView, period, sampleView), [buildView, period, sampleView]);
  // Year-by-year charts are not repeated on the page: the cards carry them, and the cards'
  // details, the slideshow and the printed report still show every chart.
  const shown = (sections: ActivityView["sections"]) =>
    sections.flatMap((section) => section.charts).filter((chart) => !chart.detailOnly && !isYearSeries(chart.items));
  const main = shown(view.sections.slice(0, view.cards.length));
  const extra = view.sections.slice(view.cards.length);
  const top = main.filter((chart) => !chart.after);
  // In the order listed, so that one moved chart can follow another.
  for (const chart of [...shown(extra), ...main]) {
    if (chart.after) top.splice(top.findIndex((c) => c.title === chart.after) + 1, 0, chart);
  }
  const groups = [
    { title, charts: top, threeColumns: view.threeColumns },
    ...extra.map((section) => ({
      title: section.title,
      charts: shown([section]).filter((chart) => !chart.after),
      threeColumns: false,
    })),
  ].filter((group) => group.charts.length > 0);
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
                      {...(cardPages
                        ? { href: withPeriod(`${cardPages.path}/${cardPages.slugs[card.id]}`, period) }
                        : { onOpen: () => setOpenCard(index) })}
                      corner={<HeadlineTrend chart={trends[card.id]} />}
                    />
                  </div>
                ))}
              </div>
            </section>

            {groups.map((group) => (
              <DashboardSection key={group.title} title={t(group.title)}>
                <div className={cn("grid grid-cols-1 gap-3 lg:grid-cols-2", group.threeColumns && "xl:grid-cols-3", group.charts.some((c) => c.inThirds) && "xl:grid-cols-6")}>
                  {toCells(group.charts).map((cell, index, cells) => (
                    <div
                      key={cell[0].title}
                      // A cell left alone on its row takes the whole width.
                      className={cn(
                        "flex flex-col gap-3 [&>*]:flex-auto",
                        cells.length % 2 === 1 && index === cells.length - 1 && "lg:col-span-2",
                        group.threeColumns && "xl:col-span-1",
                        group.charts.some((c) => c.inThirds) && (cell[0].inThirds ? "xl:col-span-2" : "xl:col-span-3")
                      )}
                    >
                      {cell.map((chart) => (
                        <ActivityChartCard key={chart.title} chart={chart} />
                      ))}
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
