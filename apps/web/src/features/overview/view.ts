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
import { growth, named, total, yearTrend, type ActivityChart, type BuildActivityView } from "@/features/activity/types";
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
export function overviewSeries(period: ReportingPeriod, panel?: { total: number; foreign?: number }) {
  const years = YEARS_UNTIL[period];
  const students = panel?.total ?? STUDENT_HEADCOUNT[years - 1];
  // Earlier years keep the sample growth, ending at the headcount shown.
  const headcounts = STUDENT_HEADCOUNT.map((count) => Math.round((count * students) / STUDENT_HEADCOUNT[years - 1]));
  // Foreign students are the last region row; the panel publishes their number.
  const foreign = panel?.foreign;
  const region =
    foreign === undefined
      ? scale(REGION_ROWS, students)
      : [...scale(REGION_ROWS.slice(0, -1), students - foreign), ...scale(REGION_ROWS.slice(-1), foreign)];

  return {
    studentTrend: yearTrend(headcounts, years),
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
export function buildStudentProfile(period: ReportingPeriod, t: TFunction, panel?: { total: number; foreign?: number }) {
  const series = overviewSeries(period, panel);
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

export function buildOverviewCharts(period: ReportingPeriod, t: TFunction, studentTotal?: number, staffTotal?: number) {
  const series = overviewSeries(period, studentTotal ? { total: studentTotal } : undefined);
  // As for students: the sample growth, ending at the headcount shown.
  const lastStaff = series.staffTrend[series.staffTrend.length - 1].count;
  const staffTrend = staffTotal
    ? series.staffTrend.map((item) => ({ ...item, count: Math.round((item.count * staffTotal) / lastStaff) }))
    : series.staffTrend;
  return {
    trends: [
      overviewChart(t, "bars", "Talabalar soni dinamikasi", "blue", series.studentTrend, "#3E5BA1"),
      overviewChart(t, "bars", "Xodimlar soni dinamikasi", "indigo", staffTrend, "#5C61A2"),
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
  t: TFunction,
  studentTotal?: number,
  staffTotal?: number
): Record<"students" | "faculties" | "teachers", ActivityChart> {
  const series = overviewSeries(period);
  const [students, teachers] = buildOverviewCharts(period, t, studentTotal, staffTotal).trends;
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
export function buildSectionSummaries(
  period: ReportingPeriod,
  t: TFunction,
  /** Views with real totals laid over the sample ones, by section. */
  live: Partial<Record<(typeof SECTIONS)[number]["id"], BuildActivityView>> = {}
) {
  return SECTIONS.map(({ id, href, title, accent, build: sample }) => {
    const build = live[id] ?? sample;
    const trends = cardTrends(build, period, live[id] ? sample : undefined);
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
