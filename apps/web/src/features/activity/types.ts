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

export interface ActivityChart {
  /** "hbars" suits long category lists such as districts. */
  type: "donut" | "bars" | "hbars";
  /** Uzbek source strings; translated where they are rendered. */
  title: string;
  unit: "nafar" | "ta" | "%" | "mlrd so'm";
  accent: CardAccent;
  /** Bar colour; donuts take their colours from the items. */
  color?: string;
  /** Item names are already localized. */
  items: NamedCount[];
}

export interface ActivityView {
  cards: ActivityCard[];
  sections: { title: string; charts: ActivityChart[] }[];
}

export type BuildActivityView = (period: ReportingPeriod, t: TFunction) => ActivityView;

export const total = (items: NamedCount[]) => items.reduce((sum, item) => sum + item.count, 0);

export const named = (rows: [string, number, string?][]): NamedCount[] =>
  rows.map(([name, count, color]) => ({ id: name, name, count, color }));

/** Year-over-year change of the last point, in percent with one decimal. */
export const growth = (series: NamedCount[]) => {
  const last = series[series.length - 1].count;
  const previous = series[series.length - 2].count;
  return Number((((last - previous) / previous) * 100).toFixed(1));
};

const YEARS = ["2020/21", "2021/22", "2022/23", "2023/24", "2024/25"];

/** Five-year series cut off at the selected year, so a past period never shows later figures. */
export const yearTrend = (values: number[], length: number) =>
  named(YEARS.slice(0, length).map((year, i) => [year, values[i]]));
