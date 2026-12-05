/**
 * Synthetic sample figures for the research activity page. Not university statistics.
 * Publication categories and doctoral totals come from the university page's dataset.
 */
import { named, type NamedCount } from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";

export interface ResearchSample {
  /** Number of the five sample years visible for the period. */
  years: number;
  projects: NamedCount[];
  /** Doctoral researchers on the DSc and independent tracks; PhD is the remainder. */
  dsc: number;
  independent: number;
  intellectualProperty: NamedCount[];
  events: NamedCount[];
}

// Series for 2020/21 to 2024/25.
export const PUBLICATION_EARLIER_YEARS = [610, 690];
export const PROPERTY_EARLIER_YEARS = [68, 82];
export const PROJECT_TREND = [46, 52, 61, 70, 82];
export const DEFENCE_TREND = [38, 44, 51, 58, 66];

const projects = (state: number, industry: number, international: number) =>
  named([
    ["Davlat grantlari", state, "#539883"],
    ["Xo'jalik shartnomalari", industry, "#3E5BA1"],
    ["Xalqaro grantlar", international, "#C59752"],
  ]);

const property = (patents: number, software: number, copyright: number) =>
  named([
    ["Ixtiro va foydali model patentlari", patents, "#5C61A2"],
    ["Dasturiy mahsulot guvohnomalari", software, "#5099AC"],
    ["Mualliflik huquqi guvohnomalari", copyright, "#C59752"],
  ]);

const events = (international: number, national: number, university: number) =>
  named([
    ["Xalqaro", international],
    ["Respublika", national],
    ["Universitet miqyosida", university],
  ]);

export const RESEARCH_MOCK: Record<ReportingPeriod, ResearchSample> = {
  "2024-2025": {
    years: 5,
    projects: projects(38, 32, 12),
    dsc: 35,
    independent: 55,
    intellectualProperty: property(28, 74, 36),
    events: events(14, 26, 41),
  },
  "2023-2024": {
    years: 4,
    projects: projects(33, 28, 9),
    dsc: 32,
    independent: 51,
    intellectualProperty: property(24, 63, 31),
    events: events(11, 23, 37),
  },
  "2022-2023": {
    years: 3,
    projects: projects(29, 25, 7),
    dsc: 28,
    independent: 46,
    intellectualProperty: property(21, 49, 27),
    events: events(9, 20, 34),
  },
};
