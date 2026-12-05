/**
 * Synthetic sample figures for the finance page, in billions of soum. Not university finances.
 * Actual amounts only: plan versus actual comparisons are outside the product scope.
 */
import { named, type NamedCount } from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";

export interface FinanceSample {
  /** Number of the five sample years visible for the period. */
  years: number;
  income: NamedCount[];
  expenses: NamedCount[];
  /** Split of the infrastructure line in `expenses`. */
  investment: NamedCount[];
  /** Scholarship recipients (people). */
  recipients: NamedCount[];
}

// Series for 2020/21 to 2024/25.
export const INCOME_EARLIER_YEARS = [142, 171];
export const EXPENSE_EARLIER_YEARS = [134, 162];
export const SCHOLARSHIP_EARLIER_YEARS = [22, 26];
export const INVESTMENT_EARLIER_YEARS = [15, 20];

const income = (contract: number, budget: number, grants: number, other: number) =>
  named([
    ["Kontrakt to'lovlari", contract, "#3E5BA1"],
    ["Davlat byudjeti", budget, "#539883"],
    ["Ilmiy grant va shartnomalar", grants, "#C59752"],
    ["Boshqa tushumlar", other, "#707D8E"],
  ]);

const expenses = (
  salary: number,
  scholarship: number,
  infrastructure: number,
  utilities: number,
  research: number,
  other: number
) =>
  named([
    ["Ish haqi va ustamalar", salary, "#3E5BA1"],
    ["Stipendiyalar", scholarship, "#539883"],
    ["Moddiy-texnik baza", infrastructure, "#C59752"],
    ["Kommunal xizmatlar", utilities, "#5099AC"],
    ["Ilmiy tadqiqotlar", research, "#7D6EAC"],
    ["Boshqa xarajatlar", other, "#707D8E"],
  ]);

const investment = (construction: number, equipment: number, library: number) =>
  named([
    ["Qurilish va ta'mirlash", construction, "#5C61A2"],
    ["Jihoz va texnika", equipment, "#5099AC"],
    ["Kutubxona fondi", library, "#C59752"],
  ]);

const recipients = (state: number, named_: number, social: number) =>
  named([
    ["Davlat stipendiyasi", state, "#3E5BA1"],
    ["Nomdor stipendiyalar", named_, "#C59752"],
    ["Ijtimoiy yordam", social, "#539883"],
  ]);

export const FINANCE_MOCK: Record<ReportingPeriod, FinanceSample> = {
  "2024-2025": {
    years: 5,
    income: income(186, 58, 14, 10),
    expenses: expenses(142, 38, 34, 16, 11, 10),
    investment: investment(19, 12, 3),
    recipients: recipients(6050, 45, 620),
  },
  "2023-2024": {
    years: 4,
    income: income(158, 52, 11, 8),
    expenses: expenses(123, 34, 28, 14, 9, 8),
    investment: investment(15, 10, 3),
    recipients: recipients(5630, 38, 560),
  },
  "2022-2023": {
    years: 3,
    income: income(134, 47, 9, 7),
    expenses: expenses(107, 30, 24, 13, 7, 7),
    investment: investment(13, 9, 2),
    recipients: recipients(5040, 32, 510),
  },
};
