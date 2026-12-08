"use client";

import {
  LABORATORY_COLORS,
  LIBRARY_CHARTS,
  LIBRARY_COLORS,
  buildUniversityFacts,
  libraryBreakdown,
} from "@/features/overview/facts";
import React from "react";
import { BuildingCapacityChart } from "@/components/charts/BuildingCapacityChart";
import { StackedBarChart } from "@/components/charts/StackedBarChart";
import {
  KPI_CARDS,
  buildDormSupplySegments, buildTeachersByFaculty,
  type KpiCardConfig,
} from "@/features/dashboard/kpiCards";
import { formatNumber, formatPercentage } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/LanguageProvider";
import { SectionSummaryCard } from "@/components/overview/SectionSummaryCard";
import { buildSectionSummaries, headlineNote } from "@/features/overview/view";
import { Fit } from "./Fit";
import { Donut, PCard, SlideGrid, type SlideContext, type SlideDef } from "./primitives";

export { Donut, PCard, SlideGrid, type SlideContext, type SlideDef };

/* ---------- KPI cards ---------- */

const ACCENTS = {
  blue: {
    bar: "border-t-primary",
    bg: "from-[#D9E4F8] via-[#EBF1FB] to-white",
    icon: "bg-[#EEF2F9] text-[#3E5BA1] ring-[#DCE4F2]",
  },
  green: {
    bar: "border-t-[#539883]",
    bg: "from-[#D0EBE0] via-[#E8F5EF] to-white",
    icon: "bg-[#EDF5F2] text-[#2F7561] ring-[#D9EAE3]",
  },
  indigo: {
    bar: "border-t-[#5C61A2]",
    bg: "from-[#DDDFF5] via-[#EDEEF9] to-white",
    icon: "bg-[#F0F0F8] text-[#5C61A2] ring-[#E1E2F1]",
  },
} as const;

export function BigStat({
  card,
  value,
  compact = false,
}: {
  card: Omit<KpiCardConfig, "id" | "slug" | "valueKey">;
  value: number;
  /** Tighter spacing, for two rows of cards on a portrait stage. */
  compact?: boolean;
}) {
  const t = useT();
  const accent = ACCENTS[card.accent];
  const Icon = card.icon;
  return (
    <article
      className={cn(
        "flex min-w-0 flex-col rounded-3xl border border-t-4 border-slate-200 bg-gradient-to-br p-6 shadow-card sm:p-7",
        accent.bar,
        accent.bg,
        compact && "!p-4"
      )}
    >
      <div className="flex items-center gap-4">
        <span
          className={cn(
            "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ring-1",
            accent.icon
          )}
        >
          <Icon className="h-7 w-7" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-base font-bold uppercase tracking-widest text-slate-700 sm:text-lg">
            {t(card.title)}
          </p>
          <p className="text-sm font-semibold text-emerald-700">{card.trendText && t(card.trendText)}</p>
        </div>
      </div>

      {/* The number scales with the card width. */}
      <div className={cn("[container-type:inline-size]", compact ? "py-3" : "py-6")}>
        <p className="flex items-baseline gap-x-3">
          <span
            data-kpi-number
            className="whitespace-nowrap text-[length:clamp(48px,23cqw,112px)] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums"
          >
            {formatNumber(value)}
          </span>
          <span className="text-xl font-semibold text-slate-500 sm:text-2xl">{t(card.unit)}</span>
        </p>
      </div>

      {/* Breakdown rows share the rest of the card, so there is no dead space. */}
      <dl className="flex flex-1 flex-col divide-y divide-slate-200 rounded-2xl bg-white/75 px-5 ring-1 ring-white">
        {card.subMetrics.map((m) => (
          <div
            key={m.label}
            className={cn("flex flex-1 items-center justify-between gap-3", compact ? "min-h-11" : "min-h-14")}
          >
            <dt className="min-w-0 text-base font-medium leading-tight text-slate-600 sm:text-lg">
              {t(m.label)}
            </dt>
            <dd className="whitespace-nowrap text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
              {t(m.value)}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

/* ---------- slides ---------- */

/** Headline card of the opening slide: compact enough to share it with the section cards. */
function HeadlineStat({ ctx, card }: { ctx: SlideContext; card: KpiCardConfig }) {
  const t = useT();
  const accent = ACCENTS[card.accent];
  const Icon = card.icon;
  const stacked = ctx.stage && !ctx.wide;

  return (
    <article
      className={cn(
        "flex min-w-0 flex-col justify-between gap-3 rounded-3xl border border-t-4 border-slate-200 bg-gradient-to-br shadow-card",
        stacked ? "p-3.5" : "p-5",
        accent.bar,
        accent.bg
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-2xl ring-1",
            stacked ? "h-10 w-10" : "h-12 w-12",
            accent.icon
          )}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-base font-bold uppercase tracking-widest text-slate-700">{t(card.title)}</p>
          <p className="text-sm font-semibold text-emerald-700">{headlineNote(card, ctx.data.period, t)}</p>
        </div>
      </div>

      <div className="[container-type:inline-size]">
        <p className="flex items-baseline gap-x-2.5">
          <span
            data-kpi-number
            className={cn(
              "whitespace-nowrap font-extrabold leading-none tracking-tight text-slate-900 tabular-nums",
              // Narrow portrait cards must leave room for the unit beside the number.
              stacked ? "text-[length:clamp(32px,19cqw,60px)]" : "text-[length:clamp(40px,21cqw,92px)]"
            )}
          >
            {formatNumber(ctx.data.kpi[card.valueKey])}
          </span>
          <span className="text-xl font-semibold text-slate-500">{t(card.unit)}</span>
        </p>
      </div>

      <dl
        className={cn(
          "grid rounded-2xl bg-white/75 ring-1 ring-white",
          stacked ? "grid-cols-1 px-3 py-1" : "grid-cols-3 gap-2 px-4 py-3"
        )}
      >
        {card.subMetrics.map((m) => (
          <div key={m.label} className={cn("min-w-0", stacked && "flex justify-between gap-2 py-0.5")}>
            <dt className="text-sm font-medium leading-tight text-slate-600">{t(m.label)}</dt>
            <dd
              className={cn(
                "whitespace-nowrap font-bold text-slate-900 tabular-nums",
                stacked ? "text-sm" : "mt-1 text-lg xl:text-xl"
              )}
            >
              {t(m.value)}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function OpeningSlide({ ctx }: { ctx: SlideContext }) {
  const phone = !ctx.stage && !ctx.wide;
  const columns = (n: number) => ({ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` });

  return (
    <div className={cn("flex flex-col gap-4", ctx.stage && "min-h-0 flex-1")}>
      <div className={cn("grid gap-4", ctx.stage && "flex-[1.25]")} style={columns(phone ? 1 : 3)}>
        {KPI_CARDS.map((card) => (
          <HeadlineStat key={card.id} ctx={ctx} card={card} />
        ))}
      </div>
      <section aria-label={ctx.t("Bo'limlar bo'yicha qisqacha")} className={cn(ctx.stage && "flex flex-1 flex-col")}>
        <div
          className={cn("grid gap-4", ctx.stage && "flex-1")}
          style={columns(ctx.wide ? 4 : ctx.stage ? 2 : 1)}
        >
          {buildSectionSummaries(ctx.data.period, ctx.t).map((section) => (
            <SectionSummaryCard key={section.id} section={section} presentation />
          ))}
        </div>
      </section>
    </div>
  );
}

export const SLIDES: SlideDef[] = [
  {
    id: "kpi",
    title: "Asosiy ko'rsatkichlar",
    render: (ctx) => <OpeningSlide ctx={ctx} />,
  },
  {
    id: "students-faculty",
    title: "Talabalar soni fakultetlar kesimida",
    render: (ctx) => (
      <SlideGrid ctx={ctx} cols={1}>
        <PCard accent="blue" title="Talabalar soni fakultetlar kesimida" unit="nafar">
          <Donut
            ctx={ctx}
            data={ctx.data.students.byFaculty}
            centerLabel="Jami talaba"
            centerValue={ctx.data.kpi.totalStudents}
            unit={ctx.t("nafar")}
          />
        </PCard>
      </SlideGrid>
    ),
  },
  {
    id: "teachers-dormitory",
    title: "O'qituvchilar tarkibi va yotoqxona bilan ta'minlanganlik",
    render: (ctx) => (
      <SlideGrid ctx={ctx} cols={2}>
        <PCard accent="indigo" title="O'qituvchilar soni fakultetlar kesimida" unit="nafar">
          <Donut
            ctx={ctx}
            forceStacked
            maxRing={320}
            data={buildTeachersByFaculty(ctx.data.students.byFaculty, ctx.data.teachersAndResearch.byFaculty)}
            centerLabel="Jami o'qituvchi"
            centerValue={ctx.data.kpi.totalTeachers}
            unit={ctx.t("nafar")}
          />
        </PCard>
        <PCard accent="blue" title="Yotoqxona bilan ta'minlanganlik" unit="nafar">
          <Donut
            ctx={ctx}
            forceStacked
            maxRing={320}
            data={buildDormSupplySegments(ctx.data.students.dormitorySupply).map((s) => ({
              ...s,
              name: ctx.t(s.name),
            }))}
            centerLabel="Ta'minlanganlik"
            centerValue={formatPercentage(ctx.data.students.dormitorySupply.providedRate)}
            unit={ctx.t("nafar")}
          />
        </PCard>
      </SlideGrid>
    ),
  },
  {
    id: "infrastructure",
    title: "Infratuzilma va moddiy-texnik baza",
    render: (ctx) => (
      <SlideGrid ctx={ctx} cols={2}>
        <PCard accent="green" title="Universitet binolari va sig'imi" unit="o'rin">
          <Fit minHeight={300}>
            {(s) => (
              <BuildingCapacityChart
                data={ctx.data.infrastructure.buildings}
                unit={ctx.t("o'rin")}
                height={s.h}
                variant="presentation"
              />
            )}
          </Fit>
        </PCard>
        <PCard accent="green" title="Yotoqxona sig'imi (band va bo'sh o'rinlar)" unit="o'rin">
          <Fit minHeight={300}>
            {(s) => (
              <StackedBarChart
                data={ctx.data.infrastructure.dormitories}
                unit={ctx.t("o'rin")}
                height={s.h}
                variant="presentation"
              />
            )}
          </Fit>
        </PCard>
      </SlideGrid>
    ),
  },
  {
    id: "library",
    title: "Axborot-resurs markazi",
    render: (ctx) => (
      <SlideGrid ctx={ctx} cols={2}>
        {LIBRARY_CHARTS.map((chart) => {
          const { total, items } = libraryBreakdown(chart.stock, ctx.data.period, ctx.t);
          return (
            <PCard key={chart.stock} accent="indigo" title={chart.title} unit={chart.unit}>
              <Donut
                ctx={ctx}
                forceStacked
                maxRing={440}
                data={items.map((item, i) => ({ ...item, color: LIBRARY_COLORS[i] }))}
                centerLabel="Jami"
                centerValue={total}
                unit={ctx.t(chart.unit)}
              />
            </PCard>
          );
        })}
      </SlideGrid>
    ),
  },
  {
    id: "science",
    title: "Laboratoriyalar va ilmiy salohiyat",
    render: (ctx) => {
      const facts = buildUniversityFacts(ctx.data, formatNumber);
      const laboratories = facts.laboratories.items.map((item, i) => ({
        id: item.label,
        name: ctx.t(item.label),
        count: item.amount ?? 0,
        color: LABORATORY_COLORS[i],
      }));
      const total = laboratories.reduce((sum, item) => sum + item.count, 0);
      const share = facts.science.items[0].value;
      return (
        <SlideGrid ctx={ctx} cols={3}>
          <PCard accent="green" title="Laboratoriyalar turlari bo'yicha" unit="ta">
            <Donut
              ctx={ctx}
              forceStacked
              maxRing={290}
              data={laboratories.map((item) => ({
                ...item,
                percentage: Number(((item.count / total) * 100).toFixed(1)),
              }))}
              centerLabel="Jami"
              centerValue={total}
              unit={ctx.t("ta")}
            />
          </PCard>
          <PCard accent="indigo" title="Ilmiy darajalar" unit="nafar">
            <Donut
              ctx={ctx}
              forceStacked
              maxRing={290}
              data={ctx.data.teachersAndResearch.byDegree}
              centerLabel="Ilmiy salohiyat"
              centerValue={share ? `${share}%` : "—"}
              unit={ctx.t("nafar")}
            />
          </PCard>
          <PCard accent="indigo" title="Ilmiy unvonlar" unit="nafar">
            <Donut
              ctx={ctx}
              forceStacked
              maxRing={290}
              data={ctx.data.teachersAndResearch.byTitle}
              centerLabel="Jami o'qituvchi"
              centerValue={ctx.data.kpi.totalTeachers}
              unit={ctx.t("nafar")}
            />
          </PCard>
        </SlideGrid>
      );
    },
  },
];
