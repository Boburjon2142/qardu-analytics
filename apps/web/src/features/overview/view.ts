import {
  DISTRICT_ROWS,
  FUNDING_ROWS,
  GENDER_ROWS,
  LANGUAGE_ROWS,
  REGION_ROWS,
  STAFF_HEADCOUNT,
  FACULTY_COUNT,
  STUDENT_HEADCOUNT,
} from "@/data/mocks/overview.mock";
import { growth, named, total, yearTrend, type ActivityChart } from "@/features/activity/types";
import { buildCultureView } from "@/features/culture/view";
import { cardTrends } from "@/features/activity/cardTrends";
import { monthsOf } from "@/features/activity/months";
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
    facultyTrend: yearTrend(FACULTY_COUNT, years),
    gender: scale(GENDER_ROWS, students),
    funding: scale(FUNDING_ROWS, students),
    language: scale(LANGUAGE_ROWS, students),
    region,
    districts: scale(DISTRICT_ROWS, region[0].count),
  };
}

function overviewChart(
  t: TFunction,
  type: ActivityChart["type"],
  title: string,
  accent: ActivityChart["accent"],
  items: ActivityChart["items"],
  color?: string
): ActivityChart {
  return {
    type,
    title,
    unit: "nafar",
    accent,
    color,
    items: items.map((item) => ({ ...item, name: t(item.name) })),
  };
}

/** Who the students are and where they come from. */
export function buildStudentProfile(period: ReportingPeriod, t: TFunction) {
  const series = overviewSeries(period);
  return {
    portrait: [
      overviewChart(t, "donut", "Talabalar jinsi bo'yicha", "blue", series.gender),
      overviewChart(t, "donut", "Talabalar to'lov shakli bo'yicha", "blue", series.funding),
      overviewChart(t, "donut", "Ta'lim tili bo'yicha", "blue", series.language),
    ],
    geography: [
      overviewChart(t, "donut", "Talabalar hududlar kesimida", "green", series.region),
      overviewChart(t, "hbars", "Qashqadaryo viloyati tuman va shaharlari", "green", series.districts, "#509A95"),
    ],
  };
}

export function buildOverviewCharts(period: ReportingPeriod, t: TFunction) {
  const series = overviewSeries(period);
  return {
    trends: [
      overviewChart(t, "bars", "Talabalar soni dinamikasi", "blue", series.studentTrend, "#3E5BA1"),
      overviewChart(t, "bars", "Xodimlar soni dinamikasi", "indigo", series.staffTrend, "#5C61A2"),
    ],
  };
}

/** Remark of a headline card for the selected year; the students' one is their growth. */
export function headlineNote(
  card: { id: string; trendText?: string },
  period: ReportingPeriod,
  t: TFunction
) {
  if (card.id !== "students") return card.trendText && t(card.trendText);
  const change = growth(overviewSeries(period).studentTrend);
  return change < 0
    ? t("−{n}% kamayish", { n: Math.abs(change) })
    : t("+{n}% o'sish", { n: change });
}

/** The yearly series behind each headline card of the university page. */
export function buildHeadlineTrends(
  period: ReportingPeriod,
  t: TFunction
): Record<"students" | "faculties" | "teachers", ActivityChart> {
  const series = overviewSeries(period);
  const [students, teachers] = buildOverviewCharts(period, t).trends;
  const withMonths = (key: string, chart: ActivityChart) => ({
    ...chart,
    months: monthsOf(key, period, chart.items),
  });
  return {
    students: withMonths("students", students),
    teachers: withMonths("teachers", teachers),
    faculties: withMonths("faculties", {
      type: "bars",
      title: "Fakultetlar soni dinamikasi",
      unit: "ta",
      accent: "green",
      color: "#539883",
      items: series.facultyTrend,
    }),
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
  return SECTIONS.map(({ id, href, title, accent, build }) => {
    const trends = cardTrends(build, period);
    return {
      id,
      href,
      accent,
      title: t(title),
      rows: build(period, t)
        .cards.slice(0, 3)
        .map((card) => ({
          label: card.title,
          value: formatNumber(card.value),
          unit: card.unit,
          trend: trends[card.id],
        })),
    };
  });
}

export type SectionSummary = ReturnType<typeof buildSectionSummaries>[number];
