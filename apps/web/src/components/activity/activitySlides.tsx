import React from "react";
import { FactTiles } from "@/components/dashboard/FactsCard";
import type { FactGroup } from "@/features/overview/facts";
import {
  BigStat,
  PCard,
  SlideGrid,
  type SlideDef,
} from "@/components/presentation/slides";
import type { ActivityView } from "@/features/activity/types";
import { cn } from "@/lib/utils";
import { SlideChart } from "@/components/presentation/SlideChart";

/** Full-screen slides of an activity page: the headline cards, two charts per slide, then its figures. */
export function buildActivitySlides(view: ActivityView, facts?: FactGroup): SlideDef<ActivityView>[] {
  return [
    {
      id: "kpi",
      title: "Asosiy ko'rsatkichlar",
      render: (ctx) => {
        // Four cards: one row on landscape stages, two by two on portrait ones.
        const columns = ctx.wide ? 4 : ctx.stage ? 2 : 1;
        return (
          <div className={cn("flex items-center", ctx.stage && "min-h-0 flex-1")}>
            <div
              className={cn("grid w-full gap-5", ctx.stage && ctx.wide && "h-full max-h-[580px]")}
              style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
            >
              {ctx.data.cards.map((card) => (
                <BigStat
                  key={card.id}
                  compact={ctx.stage && !ctx.wide}
                  value={card.value}
                  card={{
                    title: card.title,
                    unit: card.unit,
                    icon: card.icon,
                    accent: card.accent,
                    trendText: card.note,
                    subMetrics: card.subMetrics,
                  }}
                />
              ))}
            </div>
          </div>
        );
      },
    },
    ...view.sections.flatMap((section, index) =>
      Array.from(
        { length: Math.ceil(section.charts.length / 2) },
        (_, page): SlideDef<ActivityView> => ({
          id: `section-${index}-${page}`,
          title: section.title,
          render: (ctx) => (
            <SlideGrid ctx={ctx} cols={section.charts.length - page * 2 === 1 ? 1 : 2}>
              {ctx.data.sections[index].charts.slice(page * 2, page * 2 + 2).map((chart) => (
                <SlideChart key={chart.title} ctx={ctx} chart={chart} />
              ))}
            </SlideGrid>
          ),
        })
      )
    ),
    ...(facts
      ? [
          {
            id: "facts",
            title: facts.title,
            render: (ctx) => (
              <SlideGrid ctx={ctx} cols={1}>
                <PCard accent={facts.accent} title={facts.title}>
                  <FactTiles group={facts} />
                </PCard>
              </SlideGrid>
            ),
          } satisfies SlideDef<ActivityView>,
        ]
      : []),
  ];
}
