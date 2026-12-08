"use client";

import React from "react";
import { HeadlineTrend } from "@/components/overview/HeadlineTrend";
import type { ActivityChart } from "@/features/activity/types";
import type { Fact, FactGroup } from "@/features/overview/facts";
import { useT } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";
import { CARD_THEMES } from "./cardThemes";

/** One figure with its label; an unknown value is shown as such, never as zero. */
function FactFigure({ item, slide = false }: { item: Fact; slide?: boolean }) {
  const t = useT();
  return (
    <>
      <dt className={cn("font-medium text-slate-500", slide ? "text-lg lg:text-2xl" : "text-sm")}>{t(item.label)}</dt>
      <dd
        className={cn(
          "mt-1 font-extrabold tabular-nums text-slate-900",
          slide ? "text-5xl lg:text-7xl" : "text-2xl sm:text-3xl 2xl:text-4xl"
        )}
      >
        <span className="whitespace-nowrap">{item.value ?? "—"}</span>
        {item.value && item.unit && (
          <span className={cn("ml-1 font-semibold text-slate-500", slide ? "text-2xl" : "text-base")}>{t(item.unit)}</span>
        )}
        {!item.value && (
          <span className="block text-xs font-medium text-slate-500">{t("Ma'lumot kutilmoqda")}</span>
        )}
      </dd>
    </>
  );
}

/** The figures of one group as tiles inside a slide card. */
export function FactTiles({ group }: { group: FactGroup }) {
  return (
    <dl className="mt-2 grid flex-1 auto-rows-fr grid-cols-1 gap-3 md:grid-cols-3">
      {group.items.map((item) => (
        <div
          key={item.label}
          className="flex min-w-0 flex-col items-center justify-center rounded-xl bg-white/80 px-3 py-4 text-center ring-1 ring-slate-200/70"
        >
          <FactFigure item={item} slide />
        </div>
      ))}
    </dl>
  );
}

/** A named group on the page: every figure is a card of its own, with its yearly bars in the corner. */
export function FactCards({
  group,
  trends,
}: {
  group: FactGroup;
  trends: Record<string, ActivityChart>;
}) {
  const t = useT();
  const title = t(group.title);
  const odd = group.items.length % 2 === 1;
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-sm font-bold tracking-tight text-slate-900 sm:text-base">{title}</h2>
      <dl className={cn("grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2", odd ? "lg:grid-cols-3" : "xl:grid-cols-4")}>
        {group.items.map((item, index) => (
          <div
            key={item.label}
            className={cn(
              "relative flex min-h-[84px] min-w-0 flex-col justify-center rounded-2xl border py-3 pl-3 pr-[86px] sm:min-h-[104px] sm:py-4 sm:pl-4 sm:pr-[104px] shadow-card transition-shadow hover:shadow-cardHover",
              CARD_THEMES[group.accent].surface,
              odd && index === group.items.length - 1 && "sm:col-span-2 lg:col-span-1"
            )}
          >
            <FactFigure item={item} />
            {trends[item.label] && (
              <div className="absolute right-2 top-2">
                <HeadlineTrend chart={trends[item.label]} />
              </div>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
