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
  named,
  total,
  yearTrend,
  type ActivityPlan,
  type BuildActivityView,
  type NamedCount,
} from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { allocate } from "@/features/kpi/allocate";
import { formatNumber } from "@/lib/formatters";
import { MONTHS } from "@/data/mocks/months.mock";

const SAMPLE_PERIODS: ReportingPeriod[] = ["2022-2023", "2023-2024", "2024-2025"];

const COLORS = ["#3E5BA1", "#539883", "#5C61A2", "#5099AC", "#C59752"];

/** `whole` split into named sample parts that always add up to it. */
const split = (whole: number, parts: [string, number][]) =>
  named(allocate(whole, parts.map(([, weight]) => weight)).map((count, i) => [parts[i][0], count, COLORS[i]]));

/** Proposed blocks under the page's figures: sample data, to be kept or dropped by the owner. */
function extraSeries(period: ReportingPeriod) {
  const series = cultureSeries(period);
  const clubMembers = series.clubTrend[series.clubTrend.length - 1].count;
  const students = getDatasetByPeriod(period).kpi.totalStudents;
  // Students counted once each, so far fewer than the memberships.
  const covered = Math.round(students * 0.52);
  return {
    coverage: split(covered, [["1-kurs", 34], ["2-kurs", 29], ["3-kurs", 22], ["4-kurs", 15]]),
    volunteers: split(Math.round(clubMembers * 0.18), [
      ["Ekologiya", 30],
      ["Ijtimoiy yordam", 28],
      ["Ma'rifat targ'iboti", 24],
      ["Tadbirlarni tashkil etish", 18],
    ]),
    // Winners are shown only as counts: no names on a public page.
    winnerLevels: named([["Xalqaro", 9], ["Respublika", 34], ["Viloyat", 58]]),
    winnerKinds: named([
      ["Fan olimpiadalari", 41],
      ["Ijodiy tanlovlar", 33],
      ["Startap va innovatsiya", 15],
      ["Zakovat va intellektual o'yinlar", 12],
    ]),
    facilities: named([
      ["Sport zallari", 6],
      ["Ochiq maydonlar", 9],
      ["Trenajyor zallari", 4],
      ["Shaxmat xonalari", 3],
    ]),
    groups: named([
      ["Teatr-studiyalar", 4],
      ["Folklor va raqs jamoalari", 7],
      ["Xor va vokal guruhlari", 5],
      ["Zakovat klublari", 12],
    ]),
  };
}

const monthly = (counts: number[]) => named(counts.map((count, i) => [MONTHS[i], count]));

/** Sample list of the running clubs; not real clubs. */
function clubPlan(period: ReportingPeriod): ActivityPlan {
  const clubs = total(CULTURE_MOCK[period].clubs);
  // Share of the clubs meeting in each month, September to August.
  const shares = [80, 92, 98, 100, 87, 96, 100, 100, 98, 92, 33, 25];
  return {
    path: "/manaviyat-va-sport/togaraklar",
    title: "Amaldagi to'garaklar",
    label: "Amalda",
    chartTitle: "To'garaklar oylar kesimida",
    listTitle: "To'garaklar ro'yxati (namuna)",
    count: clubs,
    addsUp: false,
    months: monthly(shares.map((share) => Math.round((clubs * share) / 100))),
    rows: [
      { name: "Yosh rassomlar", note: "Ijodiy", meta: "Dushanba, Payshanba" },
      { name: "Adabiyot va she'riyat", note: "Ijodiy", meta: "Seshanba, Juma" },
      { name: "Huquqiy savodxonlik", note: "Ma'rifiy", meta: "Chorshanba" },
      { name: "Robototexnika", note: "Texnik", meta: "Seshanba, Shanba" },
      { name: "Dasturlash asoslari", note: "Texnik", meta: "Dushanba, Juma" },
      { name: "Ingliz tili so'zlashuv klubi", note: "Til o'rganish", meta: "Chorshanba, Shanba" },
    ],
  };
}

/** Sample plan of the coming events; not real events. */
function eventPlan(period: ReportingPeriod): ActivityPlan {
  return {
    path: "/manaviyat-va-sport/tadbirlar",
    title: "Rejalashtirilgan tadbirlar",
    label: "Rejada",
    chartTitle: "O'tkazilgan tadbirlar",
    listTitle: "Rejalashtirilgan tadbirlar",
    count: 5,
    addsUp: true,
    months: monthly(allocate(total(CULTURE_MOCK[period].events), [11, 10, 9, 10, 6, 8, 13, 11, 12, 5, 2, 3])),
    rows: [
      { name: "Vatan himoyachilari kuni tadbiri", note: "Ma'naviy-ma'rifiy", meta: "14.01.2027" },
      { name: "Alisher Navoiy tavalludiga bag'ishlangan kecha", note: "Madaniy", meta: "09.02.2027" },
      { name: "Navro'z bayrami", note: "Madaniy", meta: "20.03.2027" },
      { name: "Fakultetlararo sport musobaqasi", note: "Sport musobaqalari", meta: "15.04.2027" },
      { name: "Ekologik hasharlar haftaligi", note: "Volontyorlik", meta: "22.04.2027" },
    ],
  };
}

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
  const more = extraSeries(period);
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
          { type: "donut", title: "To'garaklar yo'nalishi", plan: clubPlan(period), inThirds: true, legendBelow: true, unit: "ta", accent: "blue", items: names(series.clubs) },
          { type: "bars", title: "To'garak a'zoliklari dinamikasi", unit: "ta", accent: "blue", color: "#3E5BA1", items: series.clubTrend },
        ],
      },
      {
        title: "Sport",
        charts: [
          { type: "bars", title: "Sport seksiyalari dinamikasi", unit: "ta", accent: "green", color: "#509A95", items: series.sectionTrend },
        ],
      },
      {
        title: "Sport yutuqlari",
        charts: [
          { type: "donut", title: "Medallar tarkibi", inThirds: true, legendBelow: true, unit: "ta", accent: "indigo", items: names(series.medals) },
        ],
      },
      {
        title: "Tadbirlar",
        charts: [
          { type: "donut", title: "Tadbirlar turi", plan: eventPlan(period), inThirds: true, legendBelow: true, unit: "ta", accent: "blue", items: names(series.events) },
          { type: "bars", title: "Tadbirlar dinamikasi", unit: "ta", accent: "blue", color: "#5099AC", items: series.eventTrend },
        ],
      },
      // No headline card of its own, so it comes after the sections that have one.
      {
        title: "Qo'shimcha ko'rsatkichlar",
        charts: [
          { type: "donut", title: "Qamrab olingan talabalar", inThirds: true, unit: "nafar", accent: "blue", items: names(more.coverage) },
          { type: "hbars", title: "Tanlov g'oliblari darajasi bo'yicha", inThirds: true, list: true, unit: "nafar", accent: "green", color: "#539883", keepOrder: true, items: names(more.winnerLevels) },
          { type: "donut", title: "Volontyorlik yo'nalishlari", inThirds: true, unit: "nafar", accent: "blue", items: names(more.volunteers) },
          { type: "hbars", title: "Tanlov g'oliblari yo'nalish bo'yicha", inThirds: true, list: true, unit: "nafar", accent: "indigo", color: "#5C61A2", items: names(more.winnerKinds) },
          { type: "hbars", title: "Sport inshootlari", inThirds: true, list: true, noShare: true, unit: "ta", accent: "green", color: "#539883", items: names(more.facilities) },
          { type: "hbars", title: "Madaniy va ijodiy jamoalar", inThirds: true, list: true, noShare: true, unit: "ta", accent: "blue", color: "#5099AC", items: names(more.groups) },
        ],
      },
    ],
  };
};
