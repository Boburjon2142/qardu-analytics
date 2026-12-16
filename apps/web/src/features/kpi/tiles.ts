import type { StatDetail } from "@/components/dashboard/StatDetailDialog";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import {
  DSC_AGE,
  DSC_TENURE,
  MASTER_YEAR,
  STAFF_AGE,
} from "@/data/mocks/kpi-detail.mock";
import type { ActivityChart, NamedCount } from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { researchSeries } from "@/features/research/view";
import type { TFunction } from "@/i18n/LanguageProvider";
import { allocate } from "./allocate";
import { staffFigures, type PanelStaff } from "./staffFigures";
import { orgFigures, type PanelOrg } from "./orgFigures";
import { studentFigures, type PanelStudents } from "./studentFigures";
import { byName, levelsByFaculty, type KpiPageId } from "./view";

export interface KpiTile extends StatDetail {
  /** Path segment of the tile's own page, /korsatkichlar/<card>/<slug>. */
  slug: string;
}

/** Page addresses of the three tiles of each headline card, in the order they are built. */
export const TILE_SLUGS: Record<KpiPageId, [string, string, string]> = {
  students: ["bakalavr", "magistr", "doktorant"],
  faculties: ["kafedralar", "yonalishlar", "mutaxassisliklar"],
  teachers: ["fan-doktori", "falsafa-doktori", "professor-dotsent"],
};

/** One chart of a tile page; the values are written on the bars. */
const chart = (
  type: ActivityChart["type"],
  title: string,
  description: string,
  unit: ActivityChart["unit"],
  accent: ActivityChart["accent"],
  items: NamedCount[],
  color?: string
): ActivityChart => ({ type, title, description, unit, accent, items, color, showValues: true });

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Items from `[name, weight]` pairs that split `whole` exactly. */
function split(pairs: [string, number][], whole: number, t: TFunction): NamedCount[] {
  const parts = allocate(whole, pairs.map(([, weight]) => weight));
  return pairs.map(([name], i) => ({ id: name, name: t(name), count: parts[i] }));
}

/** One item per faculty. `values` follows `faculties`; the bar chart itself orders by value. */
function perFaculty(faculties: { id: string; name: string }[], values: number[], t: TFunction): NamedCount[] {
  return faculties
    .map((f, i) => ({ id: f.id, name: t(f.name), count: values[i] }))
    .sort((a, b) => byName(a.name, b.name));
}

function students(period: ReportingPeriod, t: TFunction, panel?: PanelStudents): StatDetail[] {
  const { byFaculty, byCourse } = studentFigures(period, panel);
  const { bachelors, masters, doctoral } = levelsByFaculty(period, panel);
  const bachelorTotal = sum(bachelors);
  const masterTotal = sum(masters);
  const courses = allocate(bachelorTotal, byCourse.map((c) => c.count));
  const research = researchSeries(period);
  // The defences are the panel's too, as on the research page.
  const defences = panel?.defences
    ? research.defenceTrend.map((item) => ({
        ...item,
        count: Math.round((item.count * panel.defences!) / research.defenceTrend[research.defenceTrend.length - 1].count),
      }))
    : research.defenceTrend;

  return [
    {
      title: t("Bakalavr"),
      value: bachelorTotal,
      unit: t("nafar"),
      charts: [
        chart("hbars", "Bakalavrlar fakultetlar bo'yicha", "Har bir fakultetda bakalavriatda necha talaba o'qiydi.", "nafar", "blue", perFaculty(byFaculty, bachelors, t), "#3E5BA1"),
        chart("bars", "Bakalavrlar kurslar bo'yicha", "Bakalavriat talabalari soni o'qish yillari kesimida.", "nafar", "blue", byCourse.map((c, i) => ({ id: c.id, name: t(c.name), count: courses[i] })), "#5099AC"),
      ],
    },
    {
      title: t("Magistr"),
      value: masterTotal,
      unit: t("nafar"),
      charts: [
        chart("hbars", "Magistrantlar fakultetlar bo'yicha", "Har bir fakultetda magistraturada necha talaba o'qiydi.", "nafar", "indigo", perFaculty(byFaculty, masters, t), "#5C61A2"),
        chart("donut", "Magistrantlar kurslar bo'yicha", "Magistratura talabalari soni o'qish yillari kesimida.", "nafar", "indigo", split(MASTER_YEAR, masterTotal, t).map((item, i) => ({ ...item, color: ["#5C61A2", "#5099AC"][i] }))),
      ],
    },
    {
      // No split by faculty here: some faculties have only a handful of doctoral students.
      title: t("Doktorant"),
      value: sum(doctoral),
      unit: t("nafar"),
      charts: [
        chart("donut", "Doktorantlar tarkibi", "Doktorantlar o'qish shakli bo'yicha.", "nafar", "indigo", split(research.doctorates.map((d): [string, number] => [d.name, d.count]), sum(doctoral), t).map((item, i) => ({ ...item, color: research.doctorates[i].color }))),
        chart("bars", "Himoyalar dinamikasi", "Yil davomida dissertatsiya himoya qilganlar soni.", "nafar", "indigo", defences, "#5C61A2"),
      ],
    },
  ];
}

function faculties(period: ReportingPeriod, t: TFunction, panel?: PanelOrg): StatDetail[] {
  const { byFaculty } = studentFigures(period, panel?.students);
  const { bachelors, masters } = levelsByFaculty(period, panel?.students);
  const { departments: DEPARTMENTS, directions: DIRECTIONS, specialities: SPECIALITIES } = orgFigures(panel);
  const of = (table: Record<string, number>) => byFaculty.map((f) => table[f.id] ?? 0);
  const perUnit = (students: number[], units: number[]) =>
    students.map((count, i) => (units[i] > 0 ? Number((count / units[i]).toFixed(1)) : 0));

  const tile = (
    title: string,
    table: Record<string, number>,
    countTitle: string,
    countText: string,
    loadTitle: string,
    loadText: string,
    load: number[]
  ): StatDetail => ({
    title: t(title),
    value: sum(of(table)),
    unit: t("ta"),
    charts: [
      chart("hbars", countTitle, countText, "ta", "green", perFaculty(byFaculty, of(table), t), "#539883"),
      chart("hbars", loadTitle, loadText, "talaba", "green", perFaculty(byFaculty, perUnit(load, of(table)), t), "#509A95"),
    ],
  });

  return [
    tile("Kafedralar", DEPARTMENTS, "Kafedralar fakultetlar bo'yicha", "Har bir fakultetda nechta kafedra bor.", "Bitta kafedraga to'g'ri keladigan talabalar", "Fakultet talabalari soni kafedralar soniga bo'lingan.", byFaculty.map((f) => f.count)),
    tile("Yo'nalishlar", DIRECTIONS, "Bakalavriat yo'nalishlari fakultetlar bo'yicha", "Bakalavriatda nechta ta'lim yo'nalishi bor.", "Bitta yo'nalishga to'g'ri keladigan bakalavrlar", "Fakultet bakalavrlari soni yo'nalishlar soniga bo'lingan.", bachelors),
    tile("Mutaxassislik", SPECIALITIES, "Magistratura mutaxassisliklari fakultetlar bo'yicha", "Magistraturada nechta mutaxassislik bor.", "Bitta mutaxassislikka to'g'ri keladigan magistrantlar", "Fakultet magistrantlari soni mutaxassisliklar soniga bo'lingan.", masters),
  ];
}

function teachers(period: ReportingPeriod, t: TFunction, panel?: PanelStaff): StatDetail[] {
  const data = getDatasetByPeriod(period);
  const { byDegree, byTitle, byFaculty: members } = staffFigures(period, panel);
  const degree = (id: string) => byDegree.find((d) => d.id === id)?.count ?? 0;
  const names = new Map(data.students.byFaculty.map((f) => [f.id, f.name]));
  const faculties = members.map((f) => ({ id: f.id, name: names.get(f.id) ?? f.facultyName }));
  const titled = byTitle.filter((item) => item.id === "prof" || item.id === "assoc_prof");
  const titledTotal = sum(titled.map((item) => item.count));
  const phdByFaculty = allocate(degree("phd"), members.map((f) => f.phdCount));
  const titledByFaculty = allocate(titledTotal, members.map((f) => f.dscCount + f.phdCount));

  return [
    {
      // No split by faculty here: some faculties have only one or two doctors of science.
      title: t("Fan doktori"),
      value: degree("dsc"),
      unit: t("nafar"),
      charts: [
        chart("bars", "Fan doktorlari yosh guruhlari bo'yicha", "Fan doktori darajasiga ega o'qituvchilar yoshi bo'yicha.", "nafar", "indigo", split(DSC_AGE, degree("dsc"), t), "#539883"),
        chart("bars", "Fan doktorlari ish staji bo'yicha", "Fan doktori darajasiga ega o'qituvchilar universitetda ishlagan yillari bo'yicha.", "nafar", "indigo", split(DSC_TENURE, degree("dsc"), t), "#509A95"),
      ],
    },
    {
      title: t("Falsafa doktori"),
      value: degree("phd"),
      unit: t("nafar"),
      charts: [
        chart("hbars", "Falsafa doktorlari fakultetlar bo'yicha", "Har bir fakultetda falsafa doktori yoki fan nomzodi darajasiga ega o'qituvchilar soni.", "nafar", "indigo", perFaculty(faculties, phdByFaculty, t), "#3E5BA1"),
        chart("bars", "Falsafa doktorlari yosh guruhlari bo'yicha", "Falsafa doktori darajasiga ega o'qituvchilar yoshi bo'yicha.", "nafar", "indigo", split(STAFF_AGE, degree("phd"), t), "#5C61A2"),
      ],
    },
    {
      title: t("Prof. / dots."),
      value: titledTotal,
      unit: t("nafar"),
      charts: [
        chart("hbars", "Professor va dotsentlar fakultetlar bo'yicha", "Har bir fakultetda professor yoki dotsent unvoniga ega o'qituvchilar soni.", "nafar", "indigo", perFaculty(faculties, titledByFaculty, t), "#5C61A2"),
        chart("donut", "Ilmiy unvon bo'yicha", "Professor va dotsentlar sonining nisbati.", "nafar", "indigo", titled.map((item) => ({ id: item.id, name: t(item.name), count: item.count, color: item.color }))),
      ],
    },
  ];
}

/** Details behind the three tiles under the headline figure, for the selected reporting period. */
export function buildKpiTiles(id: KpiPageId, period: ReportingPeriod, t: TFunction, panel?: PanelStudents, staff?: PanelStaff, org?: PanelOrg): KpiTile[] {
  const details = id === "students" ? students(period, t, panel) : id === "faculties" ? faculties(period, t, org) : teachers(period, t, staff);
  return details.map((detail, i) => ({ ...detail, slug: TILE_SLUGS[id][i] }));
}
