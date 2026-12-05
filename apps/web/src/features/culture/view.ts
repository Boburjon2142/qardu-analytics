import { CalendarDays, Dumbbell, Medal, Palette } from "lucide-react";
import {
  CLUB_MEMBERSHIP_TREND,
  CULTURE_MOCK,
  EVENT_EARLIER_YEARS,
  MEDAL_EARLIER_YEARS,
  SECTION_TREND,
} from "@/data/mocks/culture.mock";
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
export function cultureSeries(period: ReportingPeriod) {
  const sample = CULTURE_MOCK[period];
  const yearly = (earlier: number[], pick: (p: ReportingPeriod) => NamedCount[]) =>
    yearTrend([...earlier, ...SAMPLE_PERIODS.map((p) => total(pick(p)))], sample.years);

  return {
    ...sample,
    clubTrend: yearTrend(CLUB_MEMBERSHIP_TREND, sample.years),
    sectionTrend: yearTrend(SECTION_TREND, sample.years),
    medalTrend: yearly(MEDAL_EARLIER_YEARS, (p) => CULTURE_MOCK[p].medals),
    eventTrend: yearly(EVENT_EARLIER_YEARS, (p) => CULTURE_MOCK[p].events),
  };
}

export const buildCultureView: BuildActivityView = (period, t) => {
  const series = cultureSeries(period);
  const names = (items: NamedCount[]) => items.map((item) => ({ ...item, name: t(item.name) }));
  const count = (label: string, value: number) => ({ label: t(label), value: formatNumber(value) });
  const change = (trend: NamedCount[]) => {
    const value = growth(trend);
    return t("{value}% o'sish", { value: `${value >= 0 ? "+" : ""}${value}` });
  };

  const [art, science, technology] = series.clubs;
  const [football, volleyball, wrestling] = series.sportMemberships;
  const [gold, silver, bronze] = series.medals;
  const [educational, cultural, sport] = series.events;

  return {
    cards: [
      {
        id: "clubs",
        title: t("To'garaklar"),
        value: total(series.clubs),
        unit: t("ta"),
        icon: Palette,
        accent: "blue",
        note: t("{value} a'zolik", {
          value: formatNumber(series.clubTrend[series.clubTrend.length - 1].count),
        }),
        subMetrics: [
          count("Ijodiy", art.count),
          count("Ma'rifiy", science.count),
          count("Texnik", technology.count),
        ],
      },
      {
        id: "sections",
        title: t("Sport seksiyalari"),
        value: series.sportSections,
        unit: t("ta"),
        icon: Dumbbell,
        accent: "green",
        note: t("{value} a'zolik", { value: formatNumber(total(series.sportMemberships)) }),
        subMetrics: [
          count("Futbol", football.count),
          count("Voleybol", volleyball.count),
          count("Kurash", wrestling.count),
        ],
      },
      {
        id: "medals",
        title: t("Sport medallari"),
        value: total(series.medals),
        unit: t("ta"),
        icon: Medal,
        accent: "indigo",
        note: change(series.medalTrend),
        subMetrics: [
          count("Oltin", gold.count),
          count("Kumush", silver.count),
          count("Bronza", bronze.count),
        ],
      },
      {
        id: "events",
        title: t("Tadbirlar"),
        value: total(series.events),
        unit: t("ta"),
        icon: CalendarDays,
        accent: "blue",
        note: change(series.eventTrend),
        subMetrics: [
          count("Ma'rifiy", educational.count),
          count("Madaniy", cultural.count),
          count("Sport", sport.count),
        ],
      },
    ],
    sections: [
      {
        title: "To'garaklar",
        charts: [
          { type: "donut", title: "To'garaklar yo'nalishi", unit: "ta", accent: "blue", items: names(series.clubs) },
          { type: "bars", title: "To'garak a'zoliklari dinamikasi", unit: "ta", accent: "blue", color: "#3E5BA1", items: series.clubTrend },
        ],
      },
      {
        title: "Sport",
        charts: [
          { type: "bars", title: "Sport turlari bo'yicha a'zoliklar", unit: "ta", accent: "green", color: "#539883", items: names(series.sportMemberships) },
          { type: "bars", title: "Sport seksiyalari dinamikasi", unit: "ta", accent: "green", color: "#509A95", items: series.sectionTrend },
        ],
      },
      {
        title: "Sport yutuqlari",
        charts: [
          { type: "donut", title: "Medallar tarkibi", unit: "ta", accent: "indigo", items: names(series.medals) },
          { type: "bars", title: "Medallar: musobaqa darajasi", unit: "ta", accent: "indigo", color: "#5C61A2", items: names(series.medalLevels) },
        ],
      },
      {
        title: "Tadbirlar",
        charts: [
          { type: "donut", title: "Tadbirlar turi", unit: "ta", accent: "blue", items: names(series.events) },
          { type: "bars", title: "Tadbirlar dinamikasi", unit: "ta", accent: "blue", color: "#5099AC", items: series.eventTrend },
        ],
      },
    ],
  };
};
