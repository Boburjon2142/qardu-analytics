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
  type BuildActivityView,
  type NamedCount,
} from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { formatNumber } from "@/lib/formatters";

const SAMPLE_PERIODS: ReportingPeriod[] = ["2022-2023", "2023-2024", "2024-2025"];

const publicationsOf = (period: ReportingPeriod): NamedCount[] =>
  getDatasetByPeriod(period).teachersAndResearch.publications.map((p) => ({
    id: p.id,
    name: p.category,
    count: p.count,
    color: p.color,
  }));

/** The series behind the page, before translation. */
export function researchSeries(period: ReportingPeriod) {
  const sample = RESEARCH_MOCK[period];
  const doctoralTotal = getDatasetByPeriod(period).students.byLevel[2].count;
  const publicationYears = [
    ...PUBLICATION_EARLIER_YEARS,
    ...SAMPLE_PERIODS.map((p) => total(publicationsOf(p))),
  ];
  const propertyYears = [
    ...PROPERTY_EARLIER_YEARS,
    ...SAMPLE_PERIODS.map((p) => total(RESEARCH_MOCK[p].intellectualProperty)),
  ];

  return {
    publications: publicationsOf(period),
    publicationTrend: yearTrend(publicationYears, sample.years),
    projects: sample.projects,
    projectTrend: yearTrend(PROJECT_TREND, sample.years),
    doctorates: named([
      ["Tayanch doktorantura (PhD)", doctoralTotal - sample.dsc - sample.independent, "#3E5BA1"],
      ["Doktorantura (DSc)", sample.dsc, "#5C61A2"],
      ["Mustaqil izlanuvchilar", sample.independent, "#5099AC"],
    ]),
    defenceTrend: yearTrend(DEFENCE_TREND, sample.years),
    intellectualProperty: sample.intellectualProperty,
    propertyTrend: yearTrend(propertyYears, sample.years),
    events: sample.events,
    staffTitles: getDatasetByPeriod(period).teachersAndResearch.byTitle,
    staffDegrees: getDatasetByPeriod(period).teachersAndResearch.byDegree,
  };
}

export const buildResearchView: BuildActivityView = (period, t) => {
  const series = researchSeries(period);
  const names = (items: NamedCount[]) => items.map((item) => ({ ...item, name: t(item.name) }));
  const count = (label: string, value: number) => ({ label: t(label), value: formatNumber(value) });
  const change = (trend: NamedCount[]) => {
    const value = growth(trend);
    return t("{value}% o'sish", { value: `${value >= 0 ? "+" : ""}${value}` });
  };

  const [top, indexed, journals, conferences] = series.publications;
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
          count("Jurnallar", journals.count),
          count("Konferensiya", conferences.count),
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
          { type: "donut", title: "Nashrlar turi bo'yicha", unit: "ta", accent: "blue", items: names(series.publications) },
          { type: "bars", title: "Nashrlar dinamikasi", unit: "ta", accent: "blue", color: "#3E5BA1", items: series.publicationTrend },
        ],
      },
      {
        title: "Loyihalar",
        charts: [
          { type: "donut", title: "Loyihalar: moliyalashtirish manbai", unit: "ta", accent: "green", items: names(series.projects) },
          { type: "bars", title: "Loyihalar dinamikasi", unit: "ta", accent: "green", color: "#539883", items: series.projectTrend },
        ],
      },
      {
        title: "Doktorantura va himoyalar",
        charts: [
          { type: "donut", title: "Doktorantlar tarkibi", unit: "nafar", accent: "indigo", items: names(series.doctorates) },
          { type: "bars", title: "Himoyalar dinamikasi", unit: "nafar", accent: "indigo", color: "#5C61A2", items: series.defenceTrend },
        ],
      },
      {
        title: "Intellektual mulk va anjumanlar",
        charts: [
          { type: "donut", title: "Intellektual mulk turlari", unit: "ta", accent: "blue", items: names(series.intellectualProperty) },
          { type: "hbars", title: "Anjumanlar darajasi", unit: "ta", accent: "blue", color: "#5099AC", showValues: true, keepOrder: true, items: names(series.events) },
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
    ],
  };
};
