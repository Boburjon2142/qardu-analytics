import { EDUCATION_MOCK } from "@/data/mocks/education.mock";
import { FLOW_WEIGHTS, MONTHS, RATE_OFFSETS } from "@/data/mocks/months.mock";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { allocate } from "@/features/kpi/allocate";
import { named, type NamedCount } from "./types";

const series = (values: number[]) => named(values.map((value, i) => [MONTHS[i], value]));

/**
 * The selected year month by month. How a figure splits depends on what it measures:
 * - a rate is read each study month and averages to the year's rate;
 * - a total counted as it happens is divided over the months and adds up to the year's figure;
 * - anything else is a headcount, moving from last year's level to this year's.
 *
 * `key` is the card id or tile path segment; `years` ends with the selected year.
 */
export function monthsOf(key: string, period: ReportingPeriod, years: { count: number }[]): NamedCount[] {
  const value = years[years.length - 1].count;
  const previous = years[years.length - 2]?.count ?? value;

  if (key === "attendance") return series(EDUCATION_MOCK[period].attendance.byMonth.map((m) => m.count));
  if (RATE_OFFSETS[key]) return series(RATE_OFFSETS[key].map((offset) => value + offset));
  if (FLOW_WEIGHTS[key]) return series(allocate(value, FLOW_WEIGHTS[key]));
  return series(MONTHS.map((_, i) => Math.round(previous + ((value - previous) * (i + 1)) / MONTHS.length)));
}
