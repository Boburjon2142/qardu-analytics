import type { LucideIcon } from "lucide-react";
import type { CardAccent } from "@/components/dashboard/cardThemes";
import type { ReportingPeriod } from "@/features/dashboard/types";
import type { TFunction } from "@/i18n/LanguageProvider";

export interface NamedCount {
  id: string;
  name: string;
  /** People, items, or a percentage for rate series. */
  count: number;
  color?: string;
  /** "total" marks a bridge column that starts from zero (bridge charts only). */
  kind?: "total";
}

export interface ActivityCard {
  id: string;
  title: string;
  value: number;
  unit: string;
  icon: LucideIcon;
  accent: CardAccent;
  note: string;
  subMetrics: { label: string; value: string }[];
}

export interface ActivityPlan {
  path: string;
  /** Uzbek source strings, translated where they are rendered (also in rows). */
  title: string;
  label: string;
  chartTitle: string;
  listTitle: string;
  count: number;
  months: NamedCount[];
  /** Whether the months sum to a year's figure. */
  addsUp: boolean;
  rows: { name: string; note: string; meta: string }[];
}

export interface ActivityChart {
  /** "hbars" suits long category lists; "bridge" walks from a start total to an end total through signed steps. */
  type: "donut" | "bars" | "hbars" | "bridge";
  /** Uzbek source strings; translated where they are rendered. */
  title: string;
  unit: "nafar" | "ta" | "%" | "mlrd so'm" | "m²" | "talaba" | "nusxa" | "o'rin";
  accent: CardAccent;
  /** Bar colour; donuts take their colours from the items. */
  color?: string;
  /** One plain sentence under the title: what the chart counts and how to read it. Uzbek source string. */
  description?: string;
  /** A badge in the card's corner, leading to a page with the months and a list. */
  plan?: ActivityPlan;
  /** "donut" only: the legend goes under the ring instead of beside it. */
  legendBelow?: boolean;
  /** On wide screens three such charts share one row; the others of the group stay two to a row. */
  inThirds?: boolean;
  /** "hbars" only: the items are in a meaningful order (months, levels), not to be sorted by value. */
  keepOrder?: boolean;
  /** On the page, this chart sits in the block under the cards, right after the one with this title. */
  after?: string;
  /** "hbars" only: drawn as a list with the name and share above each bar. */
  list?: boolean;
  /** "list" only: the same figure cut different ways, chosen with buttons on the card. */
  views?: {
    label: string;
    items: NamedCount[];
    /** The same cut for several academic years, picked from a list; the first is shown at first. */
    choices?: { label: string; items: NamedCount[] }[];
  }[];
  /** "list" only: the items are not parts of one whole, so no percentages are shown. */
  noShare?: boolean;
  /** Left off the page; the card's details, the slideshow and the printed report still show it. */
  detailOnly?: boolean;
  /** On the page, shares the grid cell of the chart before it, one above the other. */
  stacked?: boolean;
  /** Writes the value on every bar. */
  showValues?: boolean;
  /** Item names are already localized. */
  items: NamedCount[];
  /** Yearly series only: the latest of those years month by month. */
  months?: NamedCount[];
}

export interface ActivityView {
  /**
   * Card `i` opens the charts of `sections[i]`, so both lists keep the same order. Sections past
   * the last card belong to no card and get their own heading on the page.
   */
  cards: ActivityCard[];
  sections: { title: string; charts: ActivityChart[] }[];
  /** The block under the cards takes three charts a row on wide screens. */
  threeColumns?: boolean;
}

export type BuildActivityView = (period: ReportingPeriod, t: TFunction) => ActivityView;

export const total = (items: NamedCount[]) => items.reduce((sum, item) => sum + item.count, 0);

export const named = (rows: [string, number, string?][]): NamedCount[] =>
  rows.map(([name, count, color]) => ({ id: name, name, count, color }));

/** Year-over-year change of the last point, in percent with one decimal. */
export const growth = (series: { count: number }[]) => {
  const last = series[series.length - 1].count;
  const previous = series[series.length - 2].count;
  return Number((((last - previous) / previous) * 100).toFixed(1));
};

const YEARS = ["2020/21", "2021/22", "2022/23", "2023/24", "2024/25"];

/** True when every point is an academic year ("2024/25"), i.e. the bars show change over time. */
export const isYearSeries = (series: { name: string }[]) =>
  series.length > 1 && series.every((item) => /^\d{4}\/\d{2}$/.test(item.name));

/**
 * Change of the latest point of a year series, ready to print, e.g. "↑ +7.5%". Percentages are
 * compared in points. Null when there is nothing to compare with.
 */
export const yearChange = (
  series: { name: string; count: number }[],
  unit: string
) => {
  if (!isYearSeries(series)) return null;
  const last = series[series.length - 1].count;
  const previous = series[series.length - 2].count;
  return changeText(previous, last, unit);
};

/** "↑ +7.5%" from one figure to the next; null when the earlier one is zero. */
export const changeText = (previous: number, last: number, unit: string) => {
  if (previous === 0) return null;
  const delta =
    unit === "%" ? Number((last - previous).toFixed(1)) : growth([{ count: previous }, { count: last }]);
  const sign = delta > 0 ? "↑ +" : delta < 0 ? "↓ −" : "";
  return `${sign}${Math.abs(delta)}%`;
};

/** Five-year series cut off at the selected year, so a past period never shows later figures. */
export const yearTrend = (values: number[], length: number) =>
  named(YEARS.slice(0, length).map((year, i) => [year, values[i]]));
