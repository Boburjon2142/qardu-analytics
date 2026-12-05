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
  total,
  yearTrend,
  type BuildActivityView,
  type NamedCount,
} from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { formatNumber } from "@/lib/formatters";

const SAMPLE_PERIODS: ReportingPeriod[] = ["2022-2023", "2023-2024", "2024-2025"];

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
    ],
  };
};
