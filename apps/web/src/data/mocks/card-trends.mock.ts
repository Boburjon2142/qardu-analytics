/**
 * Synthetic 2020/21 and 2021/22 values behind the small yearly charts of the cards. The later
 * three years are the cards' own figures. Not university statistics.
 */
import {
  EVENT_EARLIER_YEARS,
  MEDAL_EARLIER_YEARS,
  SECTION_TREND,
} from "./culture.mock";
import { EDUCATION_MOCK } from "./education.mock";
import {
  EXPENSE_EARLIER_YEARS,
  INCOME_EARLIER_YEARS,
  INVESTMENT_EARLIER_YEARS,
} from "./finance.mock";
import {
  PROJECT_TREND,
  PROPERTY_EARLIER_YEARS,
  PUBLICATION_EARLIER_YEARS,
} from "./research.activity.mock";

const { admission, attendance, graduation } = EDUCATION_MOCK["2024-2025"];
const firstTwo = (items: { count: number }[]) => items.slice(0, 2).map((item) => item.count);

/** Keyed by activity card id. Where the page already charts the years, those values are reused. */
export const CARD_EARLIER_YEARS: Record<string, number[]> = {
  admission: firstTwo(admission.trend),
  performance: [58, 59],
  attendance: firstTwo(attendance.byYear),
  graduation: firstTwo(graduation.trend),
  publications: PUBLICATION_EARLIER_YEARS,
  projects: PROJECT_TREND.slice(0, 2),
  doctorates: [168, 187],
  property: PROPERTY_EARLIER_YEARS,
  clubs: [66, 76],
  sections: SECTION_TREND.slice(0, 2),
  medals: MEDAL_EARLIER_YEARS,
  events: EVENT_EARLIER_YEARS,
  income: INCOME_EARLIER_YEARS,
  expenses: EXPENSE_EARLIER_YEARS,
  scholarship: [4720, 5110],
  investment: INVESTMENT_EARLIER_YEARS,
};

/** Keyed by the tile's path segment, /korsatkichlar/<card>/<tile>. */
export const TILE_EARLIER_YEARS: Record<string, number[]> = {
  bakalavr: [14900, 15900],
  magistr: [1420, 1550],
  doktorant: [168, 187],
  kafedralar: [49, 50],
  yonalishlar: [58, 61],
  mutaxassisliklar: [27, 28],
  "fan-doktori": [62, 68],
  "falsafa-doktori": [352, 378],
  "professor-dotsent": [318, 340],
};
