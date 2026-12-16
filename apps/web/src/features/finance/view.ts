import { Banknote, Building2, GraduationCap, ReceiptText } from "lucide-react";
import {
  EXPENSE_EARLIER_YEARS,
  FINANCE_MOCK,
  INCOME_EARLIER_YEARS,
  INVESTMENT_EARLIER_YEARS,
  SCHOLARSHIP_EARLIER_YEARS,
} from "@/data/mocks/finance.mock";
import {
  growth,
  named,
  total,
  yearTrend,
  type BuildActivityView,
  type NamedCount,
} from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { allocate } from "@/features/kpi/allocate";
import { formatNumber } from "@/lib/formatters";

const SAMPLE_PERIODS: ReportingPeriod[] = ["2022-2023", "2023-2024", "2024-2025"];

const COLORS = ["#3E5BA1", "#539883", "#C59752", "#5099AC", "#7D6FAE"];

/** `whole` split into named sample parts that always add up to it, to `decimals` places. */
const split = (whole: number, parts: [string, number][], decimals = 0) => {
  const unit = 10 ** decimals;
  const counts = allocate(Math.round(whole * unit), parts.map(([, weight]) => weight));
  return named(counts.map((count, i) => [parts[i][0], count / unit, COLORS[i]]));
};

/** Proposed blocks under the page's figures: sample data, to be kept or dropped by the owner. */
function extraSeries(period: ReportingPeriod) {
  const sample = FINANCE_MOCK[period];
  const [contract, , grants] = sample.income;
  const [salary] = sample.expenses;
  const utilities = sample.expenses[3];
  return {
    contractForms: split(contract.count, [["Kunduzgi", 58], ["Sirtqi", 29], ["Kechki", 9], ["Masofaviy", 4]], 1),
    contractPaid: split(contract.count, [["To'langan", 91], ["Qarzdorlik", 9]], 1),
    grantSources: split(grants.count, [["Davlat grantlari", 55], ["Xo'jalik shartnomalari", 30], ["Xalqaro grantlar", 15]], 1),
    salaryGroups: split(salary.count, [
      ["Professor-o'qituvchilar", 62],
      ["Ma'muriy-boshqaruv xodimlari", 14],
      ["O'quv-yordamchi xodimlar", 13],
      ["Texnik xodimlar", 11],
    ], 1),
    utilities: split(utilities.count, [
      ["Elektr energiyasi", 38],
      ["Issiqlik ta'minoti", 27],
      ["Tabiiy gaz", 18],
      ["Suv ta'minoti", 10],
      ["Internet va aloqa", 7],
    ], 1),
    discounts: named([
      ["Ijtimoiy himoyaga muhtojlar", 410],
      ["A'lochi talabalar", 265],
      ["Homiylik hisobidan", 120],
      ["Ta'lim krediti asosida", 1850],
    ]),
  };
}

/** The series behind the page, before translation. */
export function financeSeries(period: ReportingPeriod) {
  const sample = FINANCE_MOCK[period];
  const yearly = (earlier: number[], pick: (p: ReportingPeriod) => number) =>
    yearTrend([...earlier, ...SAMPLE_PERIODS.map(pick)], sample.years);

  return {
    ...sample,
    incomeTrend: yearly(INCOME_EARLIER_YEARS, (p) => total(FINANCE_MOCK[p].income)),
    expenseTrend: yearly(EXPENSE_EARLIER_YEARS, (p) => total(FINANCE_MOCK[p].expenses)),
    scholarshipTrend: yearly(SCHOLARSHIP_EARLIER_YEARS, (p) => FINANCE_MOCK[p].expenses[1].count),
    investmentTrend: yearly(INVESTMENT_EARLIER_YEARS, (p) => total(FINANCE_MOCK[p].investment)),
  };
}

export const buildFinanceView: BuildActivityView = (period, t) => {
  const series = financeSeries(period);
  const more = extraSeries(period);
  const names = (items: NamedCount[]) => items.map((item) => ({ ...item, name: t(item.name) }));
  const count = (label: string, value: number) => ({ label: t(label), value: formatNumber(value) });
  const change = (trend: NamedCount[]) => {
    const value = growth(trend);
    return t("{value}% o'sish", { value: `${value >= 0 ? "+" : ""}${value}` });
  };
  const money = t("mlrd so'm");

  const [contract, budget, grants] = series.income;
  const [salary, scholarship, infrastructure] = series.expenses;
  const [construction, equipment, library] = series.investment;
  const [state, namedAwards, social] = series.recipients;

  return {
    cards: [
      {
        id: "income",
        title: t("Daromadlar"),
        value: total(series.income),
        unit: money,
        icon: Banknote,
        accent: "blue",
        note: change(series.incomeTrend),
        subMetrics: [
          count("Kontrakt", contract.count),
          count("Byudjet", budget.count),
          count("Grantlar", grants.count),
        ],
      },
      {
        id: "expenses",
        title: t("Xarajatlar"),
        value: total(series.expenses),
        unit: money,
        icon: ReceiptText,
        accent: "green",
        note: change(series.expenseTrend),
        subMetrics: [
          count("Ish haqi", salary.count),
          count("Stipendiya", scholarship.count),
          count("Baza", infrastructure.count),
        ],
      },
      {
        id: "scholarship",
        title: t("Stipendiya oluvchilar"),
        value: total(series.recipients),
        unit: t("nafar"),
        icon: GraduationCap,
        accent: "indigo",
        note: t("{value} mlrd so'm", { value: scholarship.count }),
        subMetrics: [
          count("Davlat", state.count),
          count("Nomdor", namedAwards.count),
          count("Ijtimoiy", social.count),
        ],
      },
      {
        id: "investment",
        title: t("Moddiy-texnik baza"),
        value: total(series.investment),
        unit: money,
        icon: Building2,
        accent: "blue",
        note: change(series.investmentTrend),
        subMetrics: [
          count("Qurilish", construction.count),
          count("Jihozlar", equipment.count),
          count("Kutubxona", library.count),
        ],
      },
    ],
    sections: [
      {
        title: "Daromadlar",
        charts: [
          { type: "donut", title: "Daromadlar manbasi", unit: "mlrd so'm", accent: "blue", items: names(series.income) },
          { type: "bars", title: "Daromadlar dinamikasi", unit: "mlrd so'm", accent: "blue", color: "#3E5BA1", items: series.incomeTrend },
        ],
      },
      {
        title: "Xarajatlar",
        charts: [
          { type: "donut", title: "Xarajatlar tarkibi", unit: "mlrd so'm", accent: "green", items: names(series.expenses) },
          { type: "bars", title: "Xarajatlar dinamikasi", unit: "mlrd so'm", accent: "green", color: "#539883", items: series.expenseTrend },
        ],
      },
      {
        title: "Stipendiyalar",
        charts: [
          { type: "donut", title: "Stipendiya oluvchilar tarkibi", unit: "nafar", accent: "indigo", items: names(series.recipients) },
          { type: "bars", title: "Stipendiya xarajatlari dinamikasi", unit: "mlrd so'm", accent: "indigo", color: "#5C61A2", items: series.scholarshipTrend },
        ],
      },
      {
        title: "Moddiy-texnik baza",
        charts: [
          { type: "donut", title: "Moddiy-texnik baza xarajatlari", unit: "mlrd so'm", accent: "blue", items: names(series.investment) },
          { type: "bars", title: "Moddiy-texnik baza dinamikasi", unit: "mlrd so'm", accent: "blue", color: "#5099AC", items: series.investmentTrend },
        ],
      },
      // No headline card of its own, so it comes after the sections that have one.
      {
        title: "Qo'shimcha ko'rsatkichlar",
        charts: [
          { type: "donut", title: "Kontrakt tushumi ta'lim shakli bo'yicha", inThirds: true, unit: "mlrd so'm", accent: "blue", items: names(more.contractForms) },
          { type: "donut", title: "Kontrakt to'lovlari ijrosi", inThirds: true, unit: "mlrd so'm", accent: "green", items: names(more.contractPaid) },
          { type: "donut", title: "Ilmiy mablag'lar manbasi", inThirds: true, unit: "mlrd so'm", accent: "indigo", items: names(more.grantSources) },
          { type: "hbars", title: "Ish haqi fondi xodimlar toifasi bo'yicha", inThirds: true, list: true, unit: "mlrd so'm", accent: "blue", color: "#3E5BA1", items: names(more.salaryGroups) },
          { type: "hbars", title: "Kommunal xarajatlar", inThirds: true, list: true, unit: "mlrd so'm", accent: "green", color: "#539883", items: names(more.utilities) },
          { type: "hbars", title: "Kontrakt bo'yicha imtiyoz va kreditlar", inThirds: true, list: true, noShare: true, unit: "nafar", accent: "indigo", color: "#5C61A2", items: names(more.discounts) },
        ],
      },
    ],
  };
};
