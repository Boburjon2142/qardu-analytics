import { BookOpen, FlaskConical, Lightbulb, Microscope } from "lucide-react";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import {
  DEFENCE_TREND,
  PROJECT_TREND,
  PROPERTY_EARLIER_YEARS,
  PUBLICATION_EARLIER_YEARS,
  RESEARCH_MOCK,
} from "@/data/mocks/research.activity.mock";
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
import { allocate } from "@/features/kpi/allocate";
import { staffFigures } from "@/features/kpi/staffFigures";
import type { PanelResearch } from "./panel";
import { MONTHS } from "@/data/mocks/months.mock";
import { formatNumber } from "@/lib/formatters";

const SAMPLE_PERIODS: ReportingPeriod[] = ["2022-2023", "2023-2024", "2024-2025"];

const publicationsOf = (period: ReportingPeriod): NamedCount[] =>
  getDatasetByPeriod(period).teachersAndResearch.publications.map((p) => ({
    id: p.id,
    name: p.category,
    count: p.count,
    color: p.color,
  }));

const COLORS = ["#3E5BA1", "#539883", "#5C61A2", "#5099AC", "#C49652"];

/** The panel's publication kinds; the indexed ones come first, the quartiles are taken of them. */
const panelPublications = (panel: PanelResearch): NamedCount[] =>
  named([
    ["Scopus", panel.scopus, "#539883"],
    ["Web of Science", panel.wos, "#3E5BA1"],
    ["OAK jurnallari", panel.oak, "#5C61A2"],
    ["Xorijiy jurnallar", panel.foreign, "#5099AC"],
    ["Monografiyalar", panel.monographs, "#C59752"],
  ]);

/** A series brought to end at `last`, keeping the sample growth of the earlier years. */
const endingAt = (series: number[], last: number) =>
  series.map((value) => Math.round((value * last) / series[series.length - 1]));

/** `whole` split into named sample parts that always add up to it. */
const split = (whole: number, parts: [string, number][]) =>
  named(allocate(whole, parts.map(([, weight]) => weight)).map((count, i) => [parts[i][0], count, COLORS[i]]));

/** Proposed blocks under the page's figures: sample data, to be kept or dropped by the owner. */
function extraSeries(period: ReportingPeriod, panel?: PanelResearch) {
  const sample = RESEARCH_MOCK[period];
  const publications = panel ? panelPublications(panel) : publicationsOf(period);
  const indexedTotal = publications[0].count + publications[1].count;
  return {
    quartiles: split(indexedTotal, [["Q1 kvartil", 12], ["Q2 kvartil", 23], ["Q3 kvartil", 35], ["Q4 kvartil", 30]]),
    fields: split(total(publications), [
      ["Tabiiy fanlar", 27],
      ["Pedagogika va psixologiya", 24],
      ["Filologiya", 20],
      ["Iqtisodiyot", 17],
      ["Texnika va axborot texnologiyalari", 12],
    ]),
    partners: split(total(sample.intellectualProperty), [
      ["Rossiya", 30],
      ["Turkiya", 24],
      ["Janubiy Koreya", 18],
      ["Germaniya", 14],
      ["Boshqa davlatlar", 14],
    ]),
    defenceFields: split(panel?.doctoral ?? getDatasetByPeriod(period).students.byLevel[2].count, [
      ["Pedagogika fanlari", 30],
      ["Filologiya fanlari", 25],
      ["Biologiya va kimyo", 20],
      ["Iqtisodiyot fanlari", 15],
      ["Fizika-matematika", 10],
    ]),
  };
}

/** Sample plan and monthly spread (September to August) of the conferences; not real events. */
function conferencePlan(period: ReportingPeriod): ActivityPlan {
  const counts = allocate(total(RESEARCH_MOCK[period].events), [6, 9, 12, 10, 4, 7, 11, 14, 15, 7, 2, 3]);
  return {
    path: "/ilmiy-faoliyat/anjumanlar",
    title: "Rejalashtirilgan anjumanlar",
    label: "Rejada",
    chartTitle: "O'tkazilgan anjumanlar",
    listTitle: "Rejalashtirilgan anjumanlar",
    count: 5,
    addsUp: true,
    months: named(counts.map((count, i) => [MONTHS[i], count])),
    rows: [
      { name: "Yosh olimlar ilmiy anjumani", note: "Universitet miqyosida", meta: "22.01.2027" },
      { name: "Pedagogik innovatsiyalar anjumani", note: "Respublika", meta: "18.02.2027" },
      { name: "Tabiiy fanlarning dolzarb masalalari", note: "Respublika", meta: "12.03.2027" },
      { name: "Raqamli iqtisodiyot: xalqaro anjuman", note: "Xalqaro", meta: "16.04.2027" },
      { name: "Filologiya va madaniyatlararo muloqot", note: "Xalqaro", meta: "14.05.2027" },
    ],
  };
}

/** The series behind the page, before translation. */
export function researchSeries(period: ReportingPeriod, panel?: PanelResearch) {
  const sample = RESEARCH_MOCK[period];
  const publications = panel ? panelPublications(panel) : publicationsOf(period);
  const intellectualProperty = panel
    ? sample.intellectualProperty.map((item, i) => (i === 0 ? { ...item, count: panel.patents } : item))
    : sample.intellectualProperty;
  const sampleDoctoral = getDatasetByPeriod(period).students.byLevel[2].count;
  const doctoralTotal = panel?.doctoral ?? sampleDoctoral;
  const [, dsc, independent] = allocate(doctoralTotal, [sampleDoctoral - sample.dsc - sample.independent, sample.dsc, sample.independent]);
  const publicationYears = [
    ...PUBLICATION_EARLIER_YEARS,
    ...SAMPLE_PERIODS.map((p) => total(publicationsOf(p))),
  ].slice(0, sample.years);
  const propertyYears = [
    ...PROPERTY_EARLIER_YEARS,
    ...SAMPLE_PERIODS.map((p) => total(RESEARCH_MOCK[p].intellectualProperty)),
  ].slice(0, sample.years);
  const defenceYears = DEFENCE_TREND.slice(0, sample.years);
  const fit = (series: number[], last: number) => (panel ? endingAt(series, last) : series);
  const staff = staffFigures(period, panel?.staff);

  return {
    publications,
    publicationTrend: yearTrend(fit(publicationYears, total(publications)), sample.years),
    projects: sample.projects,
    projectTrend: yearTrend(PROJECT_TREND, sample.years),
    doctorates: named([
      ["Tayanch doktorantura (PhD)", doctoralTotal - dsc - independent, "#3E5BA1"],
      ["Doktorantura (DSc)", dsc, "#5C61A2"],
      ["Mustaqil izlanuvchilar", independent, "#5099AC"],
    ]),
    defenceTrend: yearTrend(fit(defenceYears, panel?.defences ?? 0), sample.years),
    intellectualProperty,
    propertyTrend: yearTrend(fit(propertyYears, total(intellectualProperty)), sample.years),
    events: sample.events,
    staffTitles: staff.byTitle,
    staffDegrees: staff.byDegree,
  };
}

/** The page with the panel's totals laid over the current year, where they are known. */
export const researchViewWith = (live?: PanelResearch): BuildActivityView => (period, t) => {
  const panel = period === "2024-2025" ? live : undefined;
  const series = researchSeries(period, panel);
  const more = extraSeries(period, panel);
  const names = (items: NamedCount[]) => items.map((item) => ({ ...item, name: t(item.name) }));
  const count = (label: string, value: number) => ({ label: t(label), value: formatNumber(value) });
  const change = (trend: NamedCount[]) => {
    const value = growth(trend);
    return t("{value}% o'sish", { value: `${value >= 0 ? "+" : ""}${value}` });
  };

  const [top, indexed, journals, fourth] = series.publications;
  const [state, industry, international] = series.projects;
  const [phd, dsc, independent] = series.doctorates;
  const [patents, software, copyright] = series.intellectualProperty;

  return {
    cards: [
      {
        id: "publications",
        title: t("Ilmiy nashrlar"),
        value: total(series.publications),
        unit: t("ta"),
        icon: BookOpen,
        accent: "blue",
        note: change(series.publicationTrend),
        subMetrics: [
          count("Xalqaro baza", top.count + indexed.count),
          count("Jurnallar", panel ? panel.oak + panel.foreign : journals.count),
          panel ? count("Monografiya", panel.monographs) : count("Konferensiya", fourth.count),
        ],
      },
      {
        id: "projects",
        title: t("Ilmiy loyihalar"),
        value: total(series.projects),
        unit: t("ta"),
        icon: FlaskConical,
        accent: "green",
        note: change(series.projectTrend),
        subMetrics: [
          count("Davlat", state.count),
          count("Xo'jalik", industry.count),
          count("Xalqaro", international.count),
        ],
      },
      {
        id: "doctorates",
        title: t("Doktorantlar"),
        value: total(series.doctorates),
        unit: t("nafar"),
        icon: Microscope,
        accent: "indigo",
        note: t("{value} nafar himoya qildi", {
          value: series.defenceTrend[series.defenceTrend.length - 1].count,
        }),
        subMetrics: [
          count("PhD", phd.count),
          count("DSc", dsc.count),
          count("Mustaqil", independent.count),
        ],
      },
      {
        id: "property",
        title: t("Intellektual mulk"),
        value: total(series.intellectualProperty),
        unit: t("ta"),
        icon: Lightbulb,
        accent: "blue",
        note: change(series.propertyTrend),
        subMetrics: [
          count("Patent", patents.count),
          count("Dasturiy", software.count),
          count("Mualliflik", copyright.count),
        ],
      },
    ],
    sections: [
      {
        title: "Nashrlar",
        charts: [
          { type: "donut", title: "Nashrlar turi bo'yicha", inThirds: true, unit: "ta", accent: "blue", items: names(series.publications) },
          { type: "bars", title: "Nashrlar dinamikasi", unit: "ta", accent: "blue", color: "#3E5BA1", items: series.publicationTrend },
        ],
      },
      {
        title: "Loyihalar",
        charts: [
          { type: "donut", title: "Loyihalar: moliyalashtirish manbai", inThirds: true, unit: "ta", accent: "green", items: names(series.projects) },
          { type: "bars", title: "Loyihalar dinamikasi", unit: "ta", accent: "green", color: "#539883", items: series.projectTrend },
        ],
      },
      {
        title: "Doktorantura va himoyalar",
        charts: [
          { type: "donut", title: "Doktorantlar tarkibi", inThirds: true, unit: "nafar", accent: "indigo", items: names(series.doctorates) },
          { type: "bars", title: "Himoyalar dinamikasi", unit: "nafar", accent: "indigo", color: "#5C61A2", items: series.defenceTrend },
        ],
      },
      {
        title: "Intellektual mulk va anjumanlar",
        charts: [
          { type: "donut", title: "Intellektual mulk turlari", inThirds: true, unit: "ta", accent: "blue", items: names(series.intellectualProperty) },
          { type: "hbars", title: "Anjumanlar darajasi", plan: conferencePlan(period), inThirds: true, list: true, unit: "ta", accent: "blue", color: "#5099AC", showValues: true, keepOrder: true, items: names(series.events) },
        ],
      },
      // No headline card of its own, so it comes after the sections that have one.
      {
        title: "Ilmiy salohiyat",
        charts: [
          { type: "donut", title: "Ilmiy unvonlar", unit: "nafar", accent: "indigo", items: names(series.staffTitles) },
          { type: "donut", title: "Ilmiy darajalar", unit: "nafar", accent: "indigo", items: names(series.staffDegrees) },
        ],
      },
      {
        title: "Qo'shimcha ko'rsatkichlar",
        charts: [
          { type: "donut", title: "Maqolalar jurnal kvartili bo'yicha", after: "Nashrlar turi bo\'yicha", inThirds: true, unit: "ta", accent: "blue", items: names(more.quartiles) },
          { type: "hbars", title: "Nashrlar fan yo'nalishlari bo'yicha", inThirds: true, list: true, unit: "ta", accent: "blue", color: "#3E5BA1", items: names(more.fields) },
          { type: "hbars", title: "Hamkorlik shartnomalari davlatlar bo'yicha", inThirds: true, list: true, unit: "ta", accent: "green", color: "#539883", items: names(more.partners) },
          { type: "hbars", title: "Izlanuvchilar fan tarmoqlari bo'yicha", inThirds: true, list: true, unit: "nafar", accent: "indigo", color: "#5C61A2", items: names(more.defenceFields) },
        ],
      },
    ],
  };
};

export const buildResearchView: BuildActivityView = researchViewWith();
