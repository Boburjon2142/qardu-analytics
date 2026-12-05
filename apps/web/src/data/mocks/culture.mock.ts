/**
 * Synthetic sample figures for the culture and sport page. Not university statistics.
 * Memberships are not unique people: one student may attend several clubs or sections.
 */
import { named, type NamedCount } from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";

export interface CultureSample {
  /** Number of the five sample years visible for the period. */
  years: number;
  clubs: NamedCount[];
  sportMemberships: NamedCount[];
  sportSections: number;
  medals: NamedCount[];
  medalLevels: NamedCount[];
  events: NamedCount[];
}

// Series for 2020/21 to 2024/25.
export const CLUB_MEMBERSHIP_TREND = [3900, 4500, 5200, 6100, 7000];
export const SECTION_TREND = [18, 20, 23, 26, 29];
export const MEDAL_EARLIER_YEARS = [74, 92];
export const EVENT_EARLIER_YEARS = [180, 232];

const clubs = (art: number, science: number, technology: number, language: number) =>
  named([
    ["Ijodiy", art, "#B56989"],
    ["Ma'rifiy", science, "#3E5BA1"],
    ["Texnik", technology, "#5099AC"],
    ["Til o'rganish", language, "#C59752"],
  ]);

const sports = (football: number, volleyball: number, wrestling: number, chess: number, other: number) =>
  named([
    ["Futbol", football],
    ["Voleybol", volleyball],
    ["Kurash", wrestling],
    ["Shaxmat", chess],
    ["Boshqa", other],
  ]);

const medals = (gold: number, silver: number, bronze: number) =>
  named([
    ["Oltin", gold, "#C59752"],
    ["Kumush", silver, "#707D8E"],
    ["Bronza", bronze, "#BE7C52"],
  ]);

const levels = (international: number, national: number, regional: number) =>
  named([
    ["Xalqaro", international],
    ["Respublika", national],
    ["Viloyat", regional],
  ]);

const events = (educational: number, cultural: number, sport: number, volunteer: number) =>
  named([
    ["Ma'naviy-ma'rifiy", educational, "#3E5BA1"],
    ["Madaniy", cultural, "#B56989"],
    ["Sport musobaqalari", sport, "#539883"],
    ["Volontyorlik", volunteer, "#C59752"],
  ]);

export const CULTURE_MOCK: Record<ReportingPeriod, CultureSample> = {
  "2024-2025": {
    years: 5,
    clubs: clubs(34, 41, 19, 26),
    sportMemberships: sports(640, 520, 410, 280, 750),
    sportSections: 29,
    medals: medals(48, 52, 67),
    medalLevels: levels(21, 64, 82),
    events: events(146, 88, 74, 52),
  },
  "2023-2024": {
    years: 4,
    clubs: clubs(30, 36, 16, 22),
    sportMemberships: sports(570, 460, 370, 240, 660),
    sportSections: 26,
    medals: medals(39, 45, 58),
    medalLevels: levels(16, 54, 72),
    events: events(128, 77, 66, 43),
  },
  "2022-2023": {
    years: 3,
    clubs: clubs(26, 31, 13, 18),
    sportMemberships: sports(500, 400, 330, 200, 570),
    sportSections: 23,
    medals: medals(31, 37, 49),
    medalLevels: levels(11, 44, 62),
    events: events(110, 66, 58, 34),
  },
};
