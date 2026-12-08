import {
  COUNTED_EARLIER_YEARS,
  LIBRARY_TYPES_MOCK,
  UNIVERSITY_FACTS_MOCK as facts,
} from "@/data/mocks/university-facts.mock";
import type { CardAccent } from "@/components/dashboard/cardThemes";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { TREND_COLORS } from "@/features/activity/cardTrends";
import { monthsOf } from "@/features/activity/months";
import { yearTrend, type ActivityChart } from "@/features/activity/types";
import { allocate } from "@/features/kpi/allocate";
import type { DashboardDataset, ReportingPeriod } from "@/features/dashboard/types";
import type { TFunction } from "@/i18n/LanguageProvider";
import { YEARS_UNTIL } from "./view";

export interface Fact {
  /** Uzbek source strings; the views translate them. */
  label: string;
  unit?: string;
  /** Ready to show; null while the figure is not known (which is not the same as zero). */
  value: string | null;
  /** The same figure as a number; null when unknown. */
  amount: number | null;
}

export interface FactGroup {
  id: "library" | "assets" | "laboratories" | "science";
  title: string;
  accent: CardAccent;
  items: Fact[];
}

/**
 * Descriptive figures of the university itself. Research capacity is counted from the dashboard
 * dataset, so it agrees with the charts that show the same things.
 */
export function buildUniversityFacts(
  data: Pick<DashboardDataset, "period" | "teachersAndResearch"> | undefined,
  format: (value: number) => string
): Record<FactGroup["id"], FactGroup> {
  const staff = data?.teachersAndResearch;
  const sumOf = (items: { id: string; count: number }[] | undefined, ids: string[]) =>
    items?.filter((item) => ids.includes(item.id)).reduce((sum, item) => sum + item.count, 0);
  const doctors = sumOf(staff?.byDegree, ["dsc"]);
  const phd = sumOf(staff?.byDegree, ["phd"]);
  const teachers = staff?.byDegree.reduce((sum, item) => sum + item.count, 0);
  const share = teachers ? Math.round((((doctors ?? 0) + (phd ?? 0)) / teachers) * 100) : null;
  // The sample series run from 2020/21; the selected year is the point that is shown.
  const now = (series: number[]) => series[YEARS_UNTIL[data?.period ?? "2024-2025"] - 1];
  const teaching = now(facts.laboratories.teaching);
  const research = now(facts.laboratories.research);
  const computer = now(facts.laboratories.computer);
  const fact = (label: string, value: number | null | undefined, unit?: string): Fact => ({
    label,
    unit,
    value: value == null ? null : format(value),
    amount: value ?? null,
  });

  return {
    library: {
      id: "library",
      title: "Axborot-resurs markazi",
      accent: "indigo",
      items: [
        fact("Kitob fondi", now(facts.library.bookStock), "nusxa"),
        fact("Elektron resurslar", now(facts.library.electronicResources), "ta"),
      ],
    },
    assets: {
      id: "assets",
      title: "Moddiy baza",
      accent: "green",
      items: [
        fact("Auditoriyalar", now(facts.assets.classrooms), "ta"),
        fact("Kompyuterlar", now(facts.assets.computers), "ta"),
        fact("Sport inshootlari", now(facts.assets.sportsFacilities), "ta"),
      ],
    },
    laboratories: {
      id: "laboratories",
      title: "Universitet laboratoriyalari",
      accent: "green",
      items: [
        fact("O'quv laboratoriyalari", teaching, "ta"),
        fact("Ilmiy-tadqiqot laboratoriyalari", research, "ta"),
        fact("Kompyuter laboratoriyalari", computer, "ta"),
      ],
    },
    science: {
      id: "science",
      title: "Ilmiy salohiyat",
      accent: "indigo",
      items: [
        fact("Ilmiy darajali o'qituvchilar ulushi", share, "%"),
        fact("Fan doktorlari", doctors, "nafar"),
        fact("Falsafa doktorlari", phd, "nafar"),
        fact("Professor va dotsentlar", sumOf(staff?.byTitle, ["prof", "assoc_prof"]), "nafar"),
      ],
    },
  };
}

const PERIODS: ReportingPeriod[] = ["2022-2023", "2023-2024", "2024-2025"];

/** 2020/21 and 2021/22 of every figure that has a sample series of its own. */
const SAMPLE_EARLIER_YEARS: Record<string, number[]> = {
  "Kitob fondi": facts.library.bookStock,
  "Elektron resurslar": facts.library.electronicResources,
  Auditoriyalar: facts.assets.classrooms,
  Kompyuterlar: facts.assets.computers,
  "Sport inshootlari": facts.assets.sportsFacilities,
  "O'quv laboratoriyalari": facts.laboratories.teaching,
  "Ilmiy-tadqiqot laboratoriyalari": facts.laboratories.research,
  "Kompyuter laboratoriyalari": facts.laboratories.computer,
};

/** Yearly series of every known figure, ending at the selected year. Keyed by label. */
export function factTrends(period: ReportingPeriod, t: TFunction): Record<string, ActivityChart> {
  const years = PERIODS.slice(0, PERIODS.indexOf(period) + 1).map((p) =>
    Object.values(buildUniversityFacts(getDatasetByPeriod(p), String))
  );

  return Object.fromEntries(
    years[years.length - 1].flatMap((group) =>
      group.items.flatMap((item, index) => {
        if (item.amount === null) return [];
        const earlier = (SAMPLE_EARLIER_YEARS[item.label] ?? COUNTED_EARLIER_YEARS[item.label]).slice(0, 2);
        const values = [
          ...earlier,
          ...years.map((groups) => groups.find((g) => g.id === group.id)!.items[index].amount!),
        ];
        const series = yearTrend(values, values.length);
        const chart: ActivityChart = {
          type: "bars",
          // Already localized: translating it again leaves it as it is.
          title: t("{name}: yillik dinamika", { name: t(item.label) }),
          unit: item.unit as ActivityChart["unit"],
          accent: group.accent,
          color: TREND_COLORS[group.accent],
          items: series,
          months: monthsOf(item.label, period, series),
        };
        return [[item.label, chart] as const];
      })
    )
  );
}

export const LIBRARY_CHARTS = [
  { stock: "bookStock", title: "Kitob fondi turlari bo'yicha", trend: "Kitob fondi", unit: "nusxa" },
  { stock: "electronicResources", title: "Elektron resurslar turlari bo'yicha", trend: "Elektron resurslar", unit: "ta" },
] as const;

export const LIBRARY_COLORS = ["#3E5BA1", "#539883", "#C59752", "#B56989"];
export const LABORATORY_COLORS = ["#3E5BA1", "#539883", "#C59752"];

/** One library stock of the selected year by type; the parts add up to the stock. */
export function libraryBreakdown(stock: keyof typeof LIBRARY_TYPES_MOCK, period: ReportingPeriod, t: TFunction) {
  const total = facts.library[stock][YEARS_UNTIL[period] - 1];
  const types = LIBRARY_TYPES_MOCK[stock];
  const parts = allocate(total, types.map(([, weight]) => weight));
  return {
    total,
    items: types.map(([name], i) => ({
      id: name,
      name: t(name),
      count: parts[i],
      percentage: Number(((parts[i] / total) * 100).toFixed(1)),
    })),
  };
}

