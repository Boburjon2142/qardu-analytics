import { CARD_EARLIER_YEARS, TILE_EARLIER_YEARS } from "@/data/mocks/card-trends.mock";
import type { CardAccent } from "@/components/dashboard/cardThemes";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { buildKpiTiles } from "@/features/kpi/tiles";
import type { KpiPageId } from "@/features/kpi/view";
import type { TFunction } from "@/i18n/LanguageProvider";
import { monthsOf } from "./months";
import { yearTrend, type ActivityChart, type BuildActivityView } from "./types";

const PERIODS: ReportingPeriod[] = ["2022-2023", "2023-2024", "2024-2025"];

export const TREND_COLORS: Record<CardAccent, string> = {
  blue: "#3E5BA1",
  green: "#539883",
  indigo: "#5C61A2",
};

const CARD_TITLES: Record<string, string> = {
  admission: "Qabul dinamikasi",
  performance: "O'zlashtirish dinamikasi",
  attendance: "Davomat dinamikasi",
  graduation: "Bitiruvchilar dinamikasi",
  publications: "Nashrlar dinamikasi",
  projects: "Loyihalar dinamikasi",
  doctorates: "Doktorantlar soni dinamikasi",
  property: "Intellektual mulk dinamikasi",
  clubs: "To'garaklar soni dinamikasi",
  sections: "Sport seksiyalari dinamikasi",
  medals: "Sport medallari dinamikasi",
  events: "Tadbirlar dinamikasi",
  income: "Daromadlar dinamikasi",
  expenses: "Xarajatlar dinamikasi",
  scholarship: "Stipendiya oluvchilar dinamikasi",
  investment: "Moddiy-texnik baza dinamikasi",
};

/** Yearly series of every card of an activity page, ending at the selected year. */
export function cardTrends(
  buildView: BuildActivityView,
  period: ReportingPeriod
): Record<string, ActivityChart> {
  // Untranslated, so that units stay the source strings charts expect.
  const views = PERIODS.slice(0, PERIODS.indexOf(period) + 1).map((p) => buildView(p, (text) => text));

  return Object.fromEntries(
    views[views.length - 1].cards.map((card, i) => {
      const values = [...CARD_EARLIER_YEARS[card.id], ...views.map((view) => view.cards[i].value)];
      const years = yearTrend(values, values.length);
      const chart: ActivityChart = {
        type: "bars",
        title: CARD_TITLES[card.id],
        unit: card.unit as ActivityChart["unit"],
        accent: card.accent,
        color: TREND_COLORS[card.accent],
        items: years,
        months: monthsOf(card.id, period, years),
      };
      return [card.id, chart];
    })
  );
}

/** Yearly series of the three tiles of a headline page, keyed by tile path segment. */
export function tileTrends(
  id: KpiPageId,
  accent: CardAccent,
  period: ReportingPeriod,
  t: TFunction
): Record<string, ActivityChart> {
  const years = PERIODS.slice(0, PERIODS.indexOf(period) + 1).map((p) => buildKpiTiles(id, p, (text) => text));

  return Object.fromEntries(
    years[years.length - 1].map((tile, i) => {
      const values = [...TILE_EARLIER_YEARS[tile.slug], ...years.map((tiles) => tiles[i].value)];
      const series = yearTrend(values, values.length);
      const chart: ActivityChart = {
        type: "bars",
        // Already localized: translating it again leaves it as it is.
        title: t("{name}: yillik dinamika", { name: t(tile.title) }),
        unit: tile.unit as ActivityChart["unit"],
        accent,
        color: TREND_COLORS[accent],
        items: series,
        months: monthsOf(tile.slug, period, series),
      };
      return [tile.slug, chart];
    })
  );
}
