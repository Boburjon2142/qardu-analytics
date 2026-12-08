import { Award, CalendarCheck, GraduationCap, UserPlus } from "lucide-react";
import {
  growth,
  total,
  type ActivityCard,
  type BuildActivityView,
  type NamedCount,
} from "@/features/activity/types";
import { EDUCATION_MOCK } from "@/data/mocks/education.mock";
import { educationExtraSections } from "@/data/mocks/education-extra.mock";
import type { TFunction } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import type { EducationDataset } from "./types";

const average = (items: NamedCount[]) => Math.round(total(items) / items.length);

const share = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** Headline figures, derived from the series so the cards and charts cannot disagree. */
export function summarize({ admission, performance, attendance, graduation }: EducationDataset) {
  const [excellent, good] = performance.grades;
  const admitted = total(admission.byLevel);
  const graduates = total(graduation.byLevel);

  return {
    admitted,
    admissionGrowth: growth(admission.trend),
    goodShare: share(excellent.count + good.count, total(performance.grades)),
    attendanceRate: average(attendance.byMonth),
    firstSemester: average(attendance.byMonth.slice(0, 5)),
    secondSemester: average(attendance.byMonth.slice(5)),
    graduates,
    employedShare: share(graduation.employment[0].count, graduates),
  };
}

export function localizeEducation(data: EducationDataset, t: TFunction): EducationDataset {
  const names = (items: NamedCount[]) => items.map((item) => ({ ...item, name: t(item.name) }));
  const { admission, performance, attendance, graduation } = data;
  return {
    admission: {
      byLevel: names(admission.byLevel),
      byFunding: names(admission.byFunding),
      byType: names(admission.byType),
      trend: admission.trend,
    },
    performance: {
      grades: names(performance.grades),
      goodShareByCourse: names(performance.goodShareByCourse),
    },
    attendance: {
      ...attendance,
      byMonth: names(attendance.byMonth),
      byCourse: names(attendance.byCourse),
    },
    graduation: {
      ...graduation,
      byLevel: names(graduation.byLevel),
      employment: names(graduation.employment),
      byField: names(graduation.byField),
    },
  };
}

function buildCards(data: EducationDataset, t: TFunction): ActivityCard[] {
  const s = summarize(data);
  const [bachelor, master, phd] = data.admission.byLevel;
  const [excellent, good, , failed] = data.performance.grades;

  return [
    {
      id: "admission",
      icon: UserPlus,
      title: t("Qabul qilinganlar"),
      value: s.admitted,
      unit: t("nafar"),
      accent: "blue",
      note: t("{value}% o'sish", { value: `${s.admissionGrowth >= 0 ? "+" : ""}${s.admissionGrowth}` }),
      subMetrics: [
        { label: t("Bakalavr"), value: formatNumber(bachelor.count) },
        { label: t("Magistr"), value: formatNumber(master.count) },
        { label: t("Doktorant"), value: formatNumber(phd.count) },
      ],
    },
    {
      id: "performance",
      icon: Award,
      title: t("O'zlashtirish"),
      value: s.goodShare,
      unit: "%",
      accent: "green",
      note: t("a'lo va yaxshi"),
      subMetrics: [
        { label: t("A'lo"), value: formatNumber(excellent.count) },
        { label: t("Yaxshi"), value: formatNumber(good.count) },
        { label: t("Qoniqarsiz"), value: formatNumber(failed.count) },
      ],
    },
    {
      id: "attendance",
      icon: CalendarCheck,
      title: t("Davomat"),
      value: s.attendanceRate,
      unit: "%",
      accent: "indigo",
      note: t("yillik o'rtacha"),
      subMetrics: [
        { label: t("1-semestr"), value: `${s.firstSemester}%` },
        { label: t("2-semestr"), value: `${s.secondSemester}%` },
        { label: t("Sababsiz"), value: `${data.attendance.unexcusedRate}%` },
      ],
    },
    {
      id: "graduation",
      icon: GraduationCap,
      title: t("Bitiruvchilar soni"),
      value: s.graduates,
      unit: t("nafar"),
      accent: "blue",
      note: t("{value}% ishga joylashgan", { value: s.employedShare }),
      subMetrics: [
        { label: t("Bakalavr"), value: formatNumber(data.graduation.byLevel[0].count) },
        { label: t("Magistr"), value: formatNumber(data.graduation.byLevel[1].count) },
        { label: t("Imtiyozli diplom"), value: formatNumber(data.graduation.honors) },
      ],
    },
  ];
}

export const buildEducationView: BuildActivityView = (period, t) => {
  const data = localizeEducation(EDUCATION_MOCK[period], t);
  const { admission, performance, attendance, graduation } = data;
  // Month by month for the chosen year and the ones before it, latest first. An academic year spans
  // two calendar years: September to December fall in the first one.
  const monthYears = (Object.keys(EDUCATION_MOCK) as (keyof typeof EDUCATION_MOCK)[])
    .filter((year) => year <= period)
    .sort()
    .reverse()
    .map((year) => {
      const start = Number(year.slice(0, 4));
      return {
        label: `${start}/${String(start + 1).slice(2)}`,
        items: EDUCATION_MOCK[year].attendance.byMonth.map((month, i) => ({
          ...month,
          name: `${t(month.name)} ${i < 4 ? start : start + 1}`,
        })),
      };
    });
  const months = monthYears[0].items;
  const [composition, ...otherSections] = educationExtraSections(period);
  const localized = (chart: (typeof composition.charts)[number]) => ({
    ...chart,
    items: chart.items.map((item) => ({ ...item, name: t(item.name) })),
  });

  return {
    cards: buildCards(data, t),
    threeColumns: true,
    sections: [
      {
        title: "Qabul",
        charts: [
          { type: "donut", title: "Qabul: ta'lim darajasi", unit: "nafar", accent: "blue", items: admission.byLevel },
          { type: "donut", title: "Qabul: moliyalashtirish turi", unit: "nafar", accent: "blue", items: admission.byFunding },
          { type: "bars", title: "Qabul dinamikasi", unit: "nafar", accent: "blue", color: "#3E5BA1", items: admission.trend },
          ...composition.charts.map(localized),
        ],
      },
      {
        title: "O'zlashtirish",
        charts: [
          { type: "hbars", title: "Baholar taqsimoti", unit: "nafar", accent: "green", detailOnly: true, keepOrder: true, showValues: true, list: true, items: performance.grades },
        ],
      },
      {
        title: "Davomat",
        charts: [
          {
            type: "hbars", title: "Davomat", unit: "%", accent: "indigo", color: "#5C61A2", list: true, detailOnly: true, keepOrder: true, showValues: true,
            items: months,
            views: [
              { label: "Oylar", items: months, choices: monthYears },
              { label: "Yillar", items: attendance.byYear },
            ],
          },
        ],
      },
      {
        title: "Bitiruv",
        charts: [
          { type: "donut", title: "Bitiruvchilar: mutaxassislik sohalari", unit: "nafar", accent: "blue", items: graduation.byField },
          { type: "donut", title: "Bitiruvchilar bandligi", unit: "nafar", accent: "blue", items: graduation.employment },
          { type: "bars", title: "Bitiruvchilar dinamikasi", unit: "nafar", accent: "blue", color: "#5C61A2", items: graduation.trend },
        ],
      },
      // Past the last card, so each of these gets its own heading on the page.
      ...otherSections.map((section) => ({
        ...section,
        charts: section.charts.map(localized),
      })),
    ],
  };
};
