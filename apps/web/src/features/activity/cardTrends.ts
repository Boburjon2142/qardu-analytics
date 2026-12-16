import { CARD_EARLIER_YEARS, TILE_EARLIER_YEARS } from "@/data/mocks/card-trends.mock";
import type { CardAccent } from "@/components/dashboard/cardThemes";
import type { ReportingPeriod } from "@/features/dashboard/types";
import type { PanelOrg } from "@/features/kpi/orgFigures";
import type { PanelStaff } from "@/features/kpi/staffFigures";
import type { PanelStudents } from "@/features/kpi/studentFigures";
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
  period: ReportingPeriod,
  sample?: BuildActivityView
): Record<string, ActivityChart> {
  const current = sample?.(period, (text) => text);
  // Untranslated, so that units stay the source strings charts expect.
  const views = PERIODS.slice(0, PERIODS.indexOf(period) + 1).map((p) => buildView(p, (text) => text));

  return Object.fromEntries(
    views[views.length - 1].cards.map((card, i) => {
      // Where the card shows a real total, earlier years keep the sample growth up to it.
      const plain = current?.cards[i].value;
      const ratio = plain ? card.value / plain : 1;
      const earlier = [...CARD_EARLIER_YEARS[card.id], ...views.slice(0, -1).map((view) => view.cards[i].value)];
      const values = [...earlier.map((value) => Math.round(value * ratio)), card.value];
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
  t: TFunction,
  panel?: PanelStudents,
  staff?: PanelStaff,
  org?: PanelOrg
): Record<string, ActivityChart> {
  const shown = panel || staff || org ? buildKpiTiles(id, period, (text) => text, panel, staff, org) : undefined;
  const years = PERIODS.slice(0, PERIODS.indexOf(period) + 1).map((p) => buildKpiTiles(id, p, (text) => text));

  return Object.fromEntries(
    years[years.length - 1].map((tile, i) => {
      const sample = [...TILE_EARLIER_YEARS[tile.slug], ...years.map((tiles) => tiles[i].value)];
      // With the panel's figure for this year, earlier years keep the sample growth up to it.
      const ratio = shown ? shown[i].value / tile.value : 1;
      const values = sample.map((value) => Math.round(value * ratio));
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
