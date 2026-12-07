import {
  DISTRICT_ROWS,
  FUNDING_ROWS,
  GENDER_ROWS,
  LANGUAGE_ROWS,
  REGION_ROWS,
  STAFF_HEADCOUNT,
  STUDENT_HEADCOUNT,
} from "@/data/mocks/overview.mock";
import { named, total, yearTrend, type ActivityChart } from "@/features/activity/types";
import { buildCultureView } from "@/features/culture/view";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { buildEducationView } from "@/features/education/summary";
import { buildFinanceView } from "@/features/finance/view";
import { buildResearchView } from "@/features/research/view";
import type { TFunction } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";

/** How many of the five years each reporting period has seen. */
export const YEARS_UNTIL: Record<ReportingPeriod, number> = {
  "2022-2023": 3,
  "2023-2024": 4,
  "2024-2025": 5,
};

/** Rescales a breakdown to `whole`; the largest part absorbs rounding so the sum stays exact. */
function scale(rows: [string, number, string?][], whole: number) {
  const base = rows.reduce((sum, [, count]) => sum + count, 0);
  const items = named(
    rows.map(([name, count, color]) => [name, Math.round((count * whole) / base), color])
  );
  const largest = items.reduce((a, b) => (b.count > a.count ? b : a));
  largest.count += whole - total(items);
  return items;
}

/** The series behind the university page, before translation. */
export function overviewSeries(period: ReportingPeriod) {
  const years = YEARS_UNTIL[period];
  const students = STUDENT_HEADCOUNT[years - 1];
  const region = scale(REGION_ROWS, students);

  return {
    studentTrend: yearTrend(STUDENT_HEADCOUNT, years),
    staffTrend: yearTrend(STAFF_HEADCOUNT, years),
    gender: scale(GENDER_ROWS, students),
    funding: scale(FUNDING_ROWS, students),
    language: scale(LANGUAGE_ROWS, students),
    region,
    districts: scale(DISTRICT_ROWS, region[0].count),
  };
}

export function buildOverviewCharts(period: ReportingPeriod, t: TFunction) {
  const series = overviewSeries(period);
  const chart = (
    type: ActivityChart["type"],
    title: string,
    accent: ActivityChart["accent"],
    items: ActivityChart["items"],
    color?: string
  ): ActivityChart => ({
    type,
    title,
    unit: "nafar",
    accent,
    color,
    items: items.map((item) => ({ ...item, name: t(item.name) })),
  });

  return {
    trends: [
      chart("bars", "Talabalar soni dinamikasi", "blue", series.studentTrend, "#3E5BA1"),
      chart("bars", "Xodimlar soni dinamikasi", "indigo", series.staffTrend, "#5C61A2"),
    ],
    portrait: [
      chart("donut", "Talabalar jinsi bo'yicha", "blue", series.gender),
      chart("donut", "Talabalar to'lov shakli bo'yicha", "blue", series.funding),
      chart("donut", "Ta'lim tili bo'yicha", "blue", series.language),
    ],
    geography: [
      chart("donut", "Talabalar hududlar kesimida", "green", series.region),
      chart("hbars", "Qashqadaryo viloyati tuman va shaharlari", "green", series.districts, "#509A95"),
    ],
  };
}

const SECTIONS = [
  { id: "education", href: "/oquv-faoliyati", title: "O'quv faoliyati", accent: "blue", build: buildEducationView },
  { id: "research", href: "/ilmiy-faoliyat", title: "Ilmiy faoliyat", accent: "indigo", build: buildResearchView },
  { id: "culture", href: "/manaviyat-va-sport", title: "Ma'naviy-ma'rifiy va sport", accent: "green", build: buildCultureView },
  { id: "finance", href: "/moliyaviy-faoliyat", title: "Moliyaviy faoliyat", accent: "blue", build: buildFinanceView },
] as const;

/** Headline figures of the other pages, taken from their own cards so they cannot disagree. */
export function buildSectionSummaries(period: ReportingPeriod, t: TFunction) {
  return SECTIONS.map(({ id, href, title, accent, build }) => ({
    id,
    href,
    accent,
    title: t(title),
    rows: build(period, t)
      .cards.slice(0, 3)
      .map((card) => ({ label: card.title, value: formatNumber(card.value), unit: card.unit })),
  }));
}

export type SectionSummary = ReturnType<typeof buildSectionSummaries>[number];
