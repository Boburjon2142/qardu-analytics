import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { EDUCATION_MOCK } from "@/data/mocks/education.mock";
import {
  ACCREDITATION_END,
  ADMISSION_DIRECTIONS,
  AREA_PER_STUDENT,
  COURSE_ATTRITION_WEIGHT,
  DUAL_STUDENTS,
  FOREIGN_BY_COUNTRY,
  JOINT_STUDENTS,
  DOCTORAL_WEIGHT,
  EMPLOYMENT_TYPE,
  GRANT_WEIGHT,
  LEAVE_REASONS,
  MASTER_WEIGHT,
  SCIENTIFIC_SHARE_EARLY_YEARS,
  SOCIAL_GROUPS,
  STAFF_AGE,
  STAFF_LEAVER_RATE,
  STAFF_TENURE,
  STUDENT_AGE,
  STUDENT_ATTRITION_RATE,
  TRAINING,
} from "@/data/mocks/kpi-detail.mock";
import { GENDER_ROWS, STAFF_HEADCOUNT, STUDENT_HEADCOUNT } from "@/data/mocks/overview.mock";
import { total, yearTrend, type ActivityChart, type NamedCount } from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { summarize } from "@/features/education/summary";
import { YEARS_UNTIL, buildStudentProfile, overviewSeries } from "@/features/overview/view";
import type { TFunction } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import type { KpiCardConfig } from "@/features/dashboard/kpiCards";
import { staffFigures, type PanelStaff } from "./staffFigures";
import { orgFigures, type PanelOrg } from "./orgFigures";
import { studentFigures, type PanelStudents } from "./studentFigures";
import { allocate, percent } from "./allocate";

export type KpiPageId = KpiCardConfig["id"];

export interface KpiTable {
  title: string;
  /** One plain sentence under the title. */
  description?: string;
  accent: ActivityChart["accent"];
  columns: { label: string; numeric: boolean }[];
  rows: { id: string; cells: string[] }[];
  /** Totals row. */
  footer?: string[];
}

/** One block of a detail page: charts, a table, or both (table first). */
export interface KpiSection {
  title: string;
  table?: KpiTable;
  charts: ActivityChart[];
  /** Charts per row on wide screens; two unless said otherwise. */
  columns?: 3;
}

const PERIODS: (ReportingPeriod | undefined)[] = [undefined, undefined, "2022-2023", "2023-2024", "2024-2025"];

/**
 * Alphabetical by code point. Locale-aware collation is avoided: the server and the browser
 * order names with apostrophes differently, which breaks hydration.
 */
export const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const row = (id: string, name: string, count: number, color?: string): NamedCount => ({ id, name, count, color });

/** Items from `[name, weight]` pairs that split `whole` exactly. */
function split(pairs: [string, number][], whole: number, t: TFunction): NamedCount[] {
  const parts = allocate(whole, pairs.map(([, weight]) => weight));
  return pairs.map(([name], index) => row(name, t(name), parts[index]));
}

const num = (value: number) => formatNumber(value);
const ratio = (value: number) => formatNumber(Number(value.toFixed(1)));

/** The detail page explains every chart in one plain sentence. */
const PROFILE_DESCRIPTIONS: Record<string, string> = {
  "Talabalar jinsi bo'yicha":
    "Talabalarning nechtasi ayol, nechtasi erkak.",
  "Talabalar to'lov shakli bo'yicha":
    "Davlat granti va to'lov-kontrakt asosida o'qiyotgan talabalar soni.",
  "Ta'lim tili bo'yicha":
    "Talabalar qaysi tilda ta'lim olayotgani.",
  "Talabalar hududlar kesimida":
    "Talabalar qaysi hududlardan kelgani.",
  "Qashqadaryo viloyati tuman va shaharlari":
    "Qashqadaryodan kelgan talabalar tuman va shaharlar kesimida.",
};

function students(period: ReportingPeriod, t: TFunction, panel?: PanelStudents): KpiSection[] {
  const figures = studentFigures(period, panel);
  const { byFaculty, byCourse, ratio } = figures;
  const years = YEARS_UNTIL[period];
  const headcount = figures.total;
  const fitted = (count: number) => Math.round(count * ratio);
  const start = fitted(STUDENT_HEADCOUNT[years - 2]);
  const education = EDUCATION_MOCK[period];
  const admitted = fitted(summarize(education).admitted);
  const graduates = fitted(total(education.graduation.byLevel));

  // Whatever the admission and graduation figures leave unexplained is made up of students
  // who came in (transfers, returns) and students who left (expelled, transferred, on leave).
  const unexplained = headcount - (start + admitted - graduates);
  let outflow = Math.round(start * STUDENT_ATTRITION_RATE);
  let inflow = outflow + unexplained;
  if (inflow < 0) {
    inflow = 0;
    outflow = -unexplained;
  }

  const movement: ActivityChart = {
    type: "bridge",
    title: "Talabalar soni yil davomida qanday o'zgardi",
    description:
      "Yil boshidagi songa yangi qabul qilinganlar qo'shiladi, bitirganlar va ketganlar ayriladi. Natijada yil oxiridagi son chiqadi.",
    unit: "nafar",
    accent: "blue",
    items: [
      { ...row("start", t("Yil boshidagi talabalar soni"), start), kind: "total" },
      row("admitted", t("Yangi qabul qilinganlar"), admitted),
      row("graduates", t("Bitirib ketganlar"), -graduates),
      row("inflow", t("Boshqa OTMdan ko'chib kelgan va o'qishni tiklaganlar"), inflow),
      row("outflow", t("Chetlashtirilgan, boshqa OTMga ko'chgan va akademik ta'tilga chiqqanlar"), -outflow),
      { ...row("end", t("Yil oxiridagi talabalar soni"), headcount), kind: "total" },
    ],
  };

  const { bachelors, masters, doctoral } = levelsByFaculty(period, panel);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

  // The panel counts doctoral students apart from the contingent, so they get no column there.
  const columns = panel ? [bachelors, masters] : [bachelors, masters, doctoral];
  const byLevelTable: KpiTable = {
    title: "Fakultetlar bo'yicha talabalar soni",
    description: panel
      ? "Har bir fakultetda bakalavriat va magistraturada necha talaba o'qiydi."
      : "Har bir fakultetda bakalavriat, magistratura va doktoranturada necha talaba o'qiydi.",
    accent: "blue",
    columns: [
      { label: t("Fakultet"), numeric: false },
      ...["Bakalavriat", "Magistratura", "Doktorantura"].slice(0, columns.length).map((label) => ({ label: t(label), numeric: true })),
      { label: t("Jami"), numeric: true },
    ],
    rows: byFaculty.map((f, i) => ({
      id: f.id,
      cells: [t(f.name), ...columns.map((column) => num(column[i])), num(f.count)],
    })),
    footer: [t("Jami"), ...columns.map((column) => num(sum(column))), num(sum(byFaculty.map((f) => f.count)))],
  };

  const grants = allocate(fitted(overviewSeries(period).funding[0].count), byFaculty.map((f) => f.count * (GRANT_WEIGHT[f.id] ?? 1)));
  const grantShare: ActivityChart = {
    type: "hbars",
    title: "Davlat granti asosida o'qiyotganlar ulushi",
    description:
      "Har bir fakultet talabalarining necha foizi davlat granti hisobidan o'qiydi. Qolganlari to'lov-kontrakt asosida o'qiydi.",
    unit: "%",
    accent: "blue",
    color: "#539883",
    items: byFaculty.map((f, i) => row(f.id, t(f.name), percent(grants[i], f.count))),
  };

  const attrition = allocate(outflow, byCourse.map((c, i) => c.count * (COURSE_ATTRITION_WEIGHT[i] ?? 1)));
  const attritionShare: ActivityChart = {
    type: "bars",
    title: "Kurslar bo'yicha o'qishni tark etganlar ulushi",
    description:
      "Har 100 ta talabadan nechtasi yil davomida chetlashtirilgan, boshqa OTMga ko'chgan yoki akademik ta'tilga chiqqan. Birinchi kurslarda bu ko'proq uchraydi.",
    unit: "%",
    accent: "indigo",
    color: "#B95E6D",
    items: byCourse.map((c, i) => row(c.id, t(c.name), percent(attrition[i], c.count))),
  };

  const age: ActivityChart = {
    type: "bars",
    title: "Talabalar yosh guruhlari bo'yicha",
    description: "Talabalar soni yosh guruhlari kesimida. Hammasi qo'shilganda jami talabalar soni chiqadi.",
    unit: "nafar",
    accent: "blue",
    color: "#5099AC",
    items: split(STUDENT_AGE, headcount, t),
  };

  const social: ActivityChart = {
    type: "hbars",
    title: "Ijtimoiy qo'llab-quvvatlash toifalari",
    description:
      "Har bir toifadagi talabalar soni. Bir talaba bir necha toifaga kirishi mumkin, shuning uchun sonlarni qo'shib bo'lmaydi.",
    unit: "nafar",
    accent: "green",
    color: "#539883",
    items: SOCIAL_GROUPS.map(([name, share]) => row(name, t(name), Math.round(headcount * share))),
  };

  const profile = buildStudentProfile(period, t, panel);
  const described = (charts: ActivityChart[]) =>
    charts.map((chart) => ({ ...chart, description: PROFILE_DESCRIPTIONS[chart.title] }));

  const level: ActivityChart = {
    type: "donut",
    title: "Talabalar soni ta'lim darajasi kesimida",
    unit: "nafar",
    accent: "blue",
    description: panel
      ? "Bakalavriat va magistraturada o'qiyotgan talabalar soni."
      : "Bakalavriat, magistratura va doktoranturada o'qiyotgan talabalar soni.",
    items: figures.byLevel.map((item) => ({ ...item, name: t(item.name) })),
  };

  const cut = (
    type: ActivityChart["type"],
    title: string,
    description: string,
    items: ActivityChart["items"]
  ): ActivityChart => ({ type, title, description, unit: "nafar", accent: "blue", items });

  /** Splits `whole` in the proportion of `source`, keeping each item's name and colour. */
  const share = (source: { name: string; count: number; color?: string }[], whole: number) => {
    const counts = allocate(whole, source.map((item) => item.count));
    return source.map((item, i) => ({ id: item.name, name: t(item.name), count: counts[i], color: item.color }));
  };
  // Dual, joint and foreign students follow the contingent in the earlier years.
  const scale = panel ? 1 : headcount / getDatasetByPeriod("2024-2025").kpi.totalStudents;
  const dual = panel?.dual ?? Math.round(DUAL_STUDENTS * scale);
  const dualByFaculty = allocate(dual, bachelors);
  const joint = JOINT_STUDENTS.map(([name, students, color]) => ({ name, count: Math.round(students * scale), color }));
  const foreignTotal = panel?.foreign ?? Math.round(sum(FOREIGN_BY_COUNTRY.map(([, count]) => count)) * scale);
  const foreignCounts = allocate(foreignTotal, FOREIGN_BY_COUNTRY.map(([, count]) => count));
  const foreign = FOREIGN_BY_COUNTRY.map(([name], i) => ({ name, count: foreignCounts[i] }));

  const cuts: ActivityChart[] = [
    cut("donut", "Talabalar jinsi bo'yicha", "Talabalar orasida ayollar va erkaklar ulushi.",
      share(GENDER_ROWS.map(([name, count, color]) => ({ name, count, color })), headcount)),
    cut("donut", "Ta'lim shakli kesimida", "Kunduzgi, sirtqi, kechki va masofaviy ta'limda o'qiyotgan talabalar ulushi.",
      share(figures.byType.map(({ name, count }) => ({ name, count })), headcount)),
    cut("donut", "Kurslar kesimida", "Har bir kursda o'qiyotgan talabalar ulushi.",
      share(byCourse.map(({ name, count }) => ({ name, count })), headcount)),
    cut("donut", "Dual ta'lim talabalari fakultetlar kesimida",
      "Dual ta'limda o'qiyotgan 3–4-kurs talabalari.",
      byFaculty.map((f, i) => row(f.id, t(f.name), dualByFaculty[i]))),
    cut("donut", "Qo'shma ta'lim dasturlari talabalari",
      "Xorijiy universitetlar bilan qo'shma dasturlarda tahsil olayotgan talabalar.",
      share(joint, sum(joint.map((item) => item.count)))),
    cut("donut", "Xorijiy talabalar", "Xorijiy davlatlardan kelgan talabalar soni.",
      share(foreign, sum(foreign.map((item) => item.count)))),
  ];

  const admittedBachelors = fitted(education.admission.byLevel.find((item) => item.name === "Bakalavriat")?.count ?? 0);
  const admission: ActivityChart = {
    type: "hbars",
    title: "Bakalavriatga yo'nalishlar bo'yicha qabul",
    description: "Shu o'quv yilida har bir ta'lim yo'nalishiga qabul qilingan talabalar soni.",
    unit: "nafar",
    accent: "blue",
    color: "#3E5BA1",
    keepOrder: true,
    items: split(ADMISSION_DIRECTIONS, admittedBachelors, t),
  };

  return [
    { title: "Talabalar kesimlari", charts: cuts, columns: 3 },
    { title: "Kontingent harakati", charts: [movement, attritionShare] },
    { title: "Fakultetlar bo'yicha talabalar soni", table: byLevelTable, charts: [] },
    { title: "Talabalar tarkibi", charts: [level, grantShare, age, social] },
    { title: "Talabalar portreti", charts: described(profile.portrait.filter((chart) => chart.title !== "Talabalar jinsi bo'yicha")) },
    { title: "Talabalar geografiyasi", charts: described(profile.geography) },
    { title: "Yo'nalishlar bo'yicha qabul", charts: [admission] },
  ];
}

/** Students of each faculty split by education level, in the order of `students.byFaculty`. */
export function levelsByFaculty(period: ReportingPeriod, panel?: PanelStudents) {
  const { byFaculty, byLevel } = studentFigures(period, panel);
  const level = (id: string) => byLevel.find((item) => item.id === id)?.count ?? 0;
  const masters = allocate(level("master"), byFaculty.map((f) => f.count * (MASTER_WEIGHT[f.id] ?? 1)));
  const doctoral = allocate(panel?.doctoral ?? level("phd"), byFaculty.map((f) => f.count * (DOCTORAL_WEIGHT[f.id] ?? 1)));
  // The panel's doctoral students come on top of the faculty totals, the sample ones are inside them.
  const bachelors = byFaculty.map((f, i) => f.count - masters[i] - (panel ? 0 : doctoral[i]));
  return { bachelors, masters, doctoral };
}

function faculties(period: ReportingPeriod, t: TFunction, panel?: PanelOrg): KpiSection[] {
  const students = studentFigures(period, panel?.students);
  const staff = staffFigures(period, panel?.staff);
  const { byFaculty } = students;
  const teachers = staff.byFaculty;
  const { departments: DEPARTMENTS, directions: DIRECTIONS, specialities: SPECIALITIES } = orgFigures(panel);
  const years = YEARS_UNTIL[period];
  const alphabetical = [...byFaculty].sort((a, b) => byName(t(a.name), t(b.name)));

  const teacherCount = (id: string) => teachers.find((f) => f.id === id)?.teacherCount ?? 0;
  // The per-faculty degree counts are not scaled with the period, so they are fitted to its totals.
  const withDegree = staff.byDegree.filter((d) => d.id !== "no_degree").reduce((a, d) => a + d.count, 0);
  const facultyDegrees = teachers.reduce((a, f) => a + f.dscCount + f.phdCount, 0);
  const degreeCount = (id: string) => {
    const f = teachers.find((item) => item.id === id);
    return f ? ((f.dscCount + f.phdCount) * withDegree) / facultyDegrees : 0;
  };

  const grants = allocate(Math.round(overviewSeries(period).funding[0].count * students.ratio), byFaculty.map((f) => f.count * (GRANT_WEIGHT[f.id] ?? 1)));
  const grantOf = (id: string) => grants[byFaculty.findIndex((f) => f.id === id)];

  const totals = {
    students: total(byFaculty),
    teachers: byFaculty.reduce((a, f) => a + teacherCount(f.id), 0),
    degree: byFaculty.reduce((a, f) => a + degreeCount(f.id), 0),
    grants: grants.reduce((a, b) => a + b, 0),
    departments: byFaculty.reduce((a, f) => a + (DEPARTMENTS[f.id] ?? 0), 0),
    directions: byFaculty.reduce((a, f) => a + (DIRECTIONS[f.id] ?? 0), 0),
    specialities: byFaculty.reduce((a, f) => a + (SPECIALITIES[f.id] ?? 0), 0),
  };

  const passport: KpiTable = {
    title: "Fakultetlar bo'yicha asosiy ma'lumotlar",
    description:
      "Fakultetlar alifbo tartibida. «Talaba / o'qituvchi» — bitta o'qituvchiga to'g'ri keladigan talabalar soni. «Ilmiy darajali» — fan doktori yoki falsafa doktori darajasiga ega o'qituvchilar ulushi.",
    accent: "green",
    columns: [
      { label: t("Fakultet"), numeric: false },
      { label: t("Kafedralar"), numeric: true },
      { label: t("Yo'nalishlar"), numeric: true },
      { label: t("Magistratura mutaxassisliklari"), numeric: true },
      { label: t("Talabalar"), numeric: true },
      { label: t("O'qituvchilar"), numeric: true },
      { label: t("Talaba / o'qituvchi"), numeric: true },
      { label: t("Ilmiy darajali o'qituvchilar, %"), numeric: true },
      { label: t("Davlat granti asosida, %"), numeric: true },
    ],
    rows: alphabetical.map((f) => ({
      id: f.id,
      cells: [
        t(f.name),
        num(DEPARTMENTS[f.id] ?? 0),
        num(DIRECTIONS[f.id] ?? 0),
        num(SPECIALITIES[f.id] ?? 0),
        num(f.count),
        num(teacherCount(f.id)),
        ratio(f.count / teacherCount(f.id)),
        ratio(percent(degreeCount(f.id), teacherCount(f.id))),
        ratio(percent(grantOf(f.id), f.count)),
      ],
    })),
    footer: [
      t("Jami"),
      num(totals.departments),
      num(totals.directions),
      num(totals.specialities),
      num(totals.students),
      num(totals.teachers),
      ratio(totals.students / totals.teachers),
      ratio(percent(totals.degree, totals.teachers)),
      ratio(percent(totals.grants, totals.students)),
    ],
  };

  const perFaculty = (
    title: string,
    description: string,
    values: Record<string, number>,
    color: string
  ): ActivityChart => ({
    type: "hbars",
    title,
    description,
    unit: "ta",
    accent: "green",
    color,
    items: alphabetical.map((f) => row(f.id, t(f.name), values[f.id] ?? 0)),
  });

  const accreditation: ActivityChart = {
    type: "bars",
    title: "Yo'nalishlarning akkreditatsiya muddati",
    description: "Nechta ta'lim yo'nalishining akkreditatsiya muddati qaysi yilda tugaydi.",
    unit: "ta",
    accent: "green",
    color: "#539883",
    items: split(ACCREDITATION_END, totals.directions, t),
  };

  const floorArea: ActivityChart = {
    type: "hbars",
    title: "Bitta talabaga to'g'ri keladigan o'quv maydoni",
    description: "O'quv xonalari va laboratoriyalarning umumiy maydoni talabalar soniga bo'lingan (kvadrat metr).",
    unit: "m²",
    accent: "green",
    color: "#509A95",
    items: alphabetical.map((f) => row(f.id, t(f.name), AREA_PER_STUDENT[f.id] ?? 0)),
  };

  const ratios: ActivityChart = {
    type: "bars",
    title: "Bitta o'qituvchiga to'g'ri keladigan talabalar (yillar bo'yicha)",
    description: "Talabalar soni o'qituvchilar soniga bo'lingan. Son o'ssa, bitta o'qituvchining talabalari ko'payganini bildiradi.",
    unit: "talaba",
    accent: "green",
    color: "#3E5BA1",
    // The sample years, scaled so that the selected one is the ratio of the headcounts shown.
    items: yearTrend(
      STUDENT_HEADCOUNT.map((value, i) =>
        Number(((value / STAFF_HEADCOUNT[i]) * (students.ratio / staff.ratio)).toFixed(1))
      ),
      years
    ),
  };

  return [
    { title: "Fakultetlar bo'yicha asosiy ma'lumotlar", table: passport, charts: [] },
    {
      title: "Yo'nalishlar va mutaxassisliklar",
      charts: [
        perFaculty("Bakalavriat yo'nalishlari fakultetlar bo'yicha", "Bakalavriatda nechta ta'lim yo'nalishi bor.", DIRECTIONS, "#3E5BA1"),
        perFaculty("Magistratura mutaxassisliklari fakultetlar bo'yicha", "Magistraturada nechta mutaxassislik bor.", SPECIALITIES, "#5C61A2"),
        accreditation,
      ],
    },
    { title: "O'quv fondi va nisbat", charts: [floorArea, ratios] },
  ];
}

/** Smallest group the public pages show on its own; smaller ones could point to a person. */
const MIN_GROUP = 10;

/**
 * Rows of a breakdown for a public page: groups under MIN_GROUP are combined into one "Boshqalar"
 * row, which takes the smallest remaining group along if it would still be under MIN_GROUP.
 */
function hideSmallGroups(rows: NamedCount[], t: TFunction): NamedCount[] {
  const big = rows.filter((r) => r.count >= MIN_GROUP);
  const small = rows.filter((r) => r.count < MIN_GROUP);
  if (small.length === 0) return rows;
  let rest = small.reduce((a, r) => a + r.count, 0);
  if (rest < MIN_GROUP && big.length > 0) {
    const smallest = big.reduce((m, r) => (r.count < m.count ? r : m));
    big.splice(big.indexOf(smallest), 1);
    rest += smallest.count;
  }
  return [...big, row("other", t("Boshqalar"), rest)].sort((a, b) => b.count - a.count);
}

function teachers(period: ReportingPeriod, t: TFunction, panel?: PanelStaff): KpiSection[] {
  const figures = staffFigures(period, panel);
  const years = YEARS_UNTIL[period];
  const headcount = figures.total;
  const start = Math.round(STAFF_HEADCOUNT[years - 2] * figures.ratio);

  const leavers = Math.round(start * STAFF_LEAVER_RATE);
  const hired = headcount - start + leavers;
  const reasons = allocate(leavers, LEAVE_REASONS.map(([, weight]) => weight));
  const movement: ActivityChart = {
    type: "bridge",
    title: "O'qituvchilar soni yil davomida qanday o'zgardi",
    description:
      "Yil boshidagi songa yangi ishga olinganlar qo'shiladi, ketganlar ayriladi. Natijada yil oxiridagi son chiqadi.",
    unit: "nafar",
    accent: "indigo",
    items: [
      { ...row("start", t("Yil boshidagi o'qituvchilar soni"), start), kind: "total" },
      row("hired", t("Yangi ishga qabul qilinganlar"), hired),
      ...LEAVE_REASONS.map(([name], i) => row(name, t(name), -reasons[i])),
      { ...row("end", t("Yil oxiridagi o'qituvchilar soni"), headcount), kind: "total" },
    ],
  };

  const scientificShare = (p: ReportingPeriod) => {
    // Only the selected year can carry the panel's figures; the others are sample years.
    const { byDegree, total: staff } = staffFigures(p, p === period ? panel : undefined);
    const doctors = byDegree.filter((d) => d.id !== "no_degree").reduce((a, d) => a + d.count, 0);
    return percent(doctors, staff);
  };
  const shares = [
    ...SCIENTIFIC_SHARE_EARLY_YEARS,
    ...PERIODS.slice(2).map((p) => scientificShare(p as ReportingPeriod)),
  ];
  const scientific: ActivityChart = {
    type: "bars",
    title: "Ilmiy darajali o'qituvchilar ulushi (yillar bo'yicha)",
    description: "Fan doktori yoki falsafa doktori darajasiga ega o'qituvchilar barcha o'qituvchilarning necha foizini tashkil etadi.",
    unit: "%",
    accent: "indigo",
    color: "#5C61A2",
    items: yearTrend(shares, years),
  };

  const byDegree: ActivityChart = {
    type: "donut",
    title: "Ilmiy daraja kesimida",
    description: "O'qituvchilar ilmiy darajasi bo'yicha: fan doktori, falsafa doktori yoki ilmiy darajasiz.",
    unit: "nafar",
    accent: "indigo",
    items: figures.byDegree.map((d) => row(d.id, t(d.name), d.count, d.color)),
  };

  const extra = panel?.extra ?? {};
  const listed = (pairs: [string, string][]) =>
    pairs.filter(([, key]) => typeof extra[key] === "number").map(([name, key]) => row(key, t(name), extra[key]));
  const staffExtra: Record<"education" | "interns", NamedCount[]> = {
    education: listed([
      ["Tyutorlar", "edu.tutor"],
      ["Dekan o'rinbosarlari", "edu.vice"],
      ["Tarbiyachi-pedagoglar", "edu.ped"],
      ["«Qalqon» xodimlari", "edu.shield"],
      ["Psixologlar", "edu.psy"],
      ["Profilaktika inspektorlari", "edu.ins"],
    ]),
    interns: listed([
      ["«El-yurt umidi» jamg'armasi", "intern.ey"],
      ["Fulbright dasturi", "intern.fb"],
      ["Innovatsion rivojlanish agentligidan", "intern.ag"],
    ]),
  };
  const extraCharts: ActivityChart[] = [];
  if (staffExtra.education.length > 0) {
    extraCharts.push({
      type: "hbars",
      title: "Tarbiyaviy ishlar xodimlari",
      description: "Talabalar bilan tarbiyaviy ishlarni olib boradigan xodimlar lavozimlar bo'yicha.",
      unit: "nafar",
      accent: "indigo",
      color: "#3E5BA1",
      items: hideSmallGroups(staffExtra.education, t),
    });
  }
  if (staffExtra.interns.length > 0) {
    const interns = typeof extra["intern.total"] === "number" ? extra["intern.total"] : undefined;
    extraCharts.push({
      type: "hbars",
      title: "Xorijiy ilmiy stajirovkalar",
      description:
        interns === undefined
          ? "Xorijda ilmiy stajirovka o'tayotgan yosh olimlar dastur bo'yicha."
          : t("Xorijda ilmiy stajirovka o'tayotgan yosh olimlar: {value} nafar. Dasturlar bo'yicha taqsimoti.", {
              value: formatNumber(interns),
            }),
      unit: "nafar",
      accent: "indigo",
      color: "#5C61A2",
      items: hideSmallGroups(staffExtra.interns, t),
    });
  }

  const bars = (title: string, description: string, pairs: [string, number][], color: string): ActivityChart => ({
    type: "bars",
    title,
    description,
    unit: "nafar",
    accent: "indigo",
    color,
    items: split(pairs, headcount, t),
  });
  const donut = (title: string, description: string, pairs: [string, number][]): ActivityChart => ({
    type: "donut",
    title,
    description,
    unit: "nafar",
    accent: "indigo",
    items: split(pairs, headcount, t),
  });

  return [
    { title: "Kadrlar harakati", charts: [movement, scientific] },
    {
      title: "Bandlik va malaka",
      charts: [
        donut("Bandlik turi bo'yicha", "O'qituvchilar ishlash shakli bo'yicha: asosiy ish joyi, o'rindoshlik yoki soatbay.", EMPLOYMENT_TYPE),
        donut("Malaka oshirish (oxirgi 3 yil)", "Oxirgi 3 yilda malaka oshirgan o'qituvchilar soni, asosiy shakli bo'yicha.", TRAINING),
      ],
    },
    {
      title: "Yosh va ish staji",
      charts: [
        bars("Yosh guruhlari bo'yicha", "O'qituvchilar soni yosh guruhlari kesimida.", STAFF_AGE, "#5C61A2"),
        bars("Ish staji bo'yicha", "O'qituvchilar soni universitetda ishlagan yillari bo'yicha.", STAFF_TENURE, "#7075B0"),
        byDegree,
      ],
    },
    ...(extraCharts.length > 0 ? [{ title: "Tarbiyaviy ishlar va xorijiy stajirovkalar", charts: extraCharts }] : []),
  ];
}

/** Detail blocks of one headline card, for the selected reporting period. */
export function buildKpiSections(id: KpiPageId, period: ReportingPeriod, t: TFunction, panel?: PanelStudents, staff?: PanelStaff, org?: PanelOrg): KpiSection[] {
  const sections = id === "students" ? students(period, t, panel) : id === "faculties" ? faculties(period, t, org) : teachers(period, t, staff);
  // The values are written on the bars, so nobody has to read them off an axis.
  return sections.map((section) => ({
    ...section,
    charts: section.charts.map((chart) => ({ ...chart, showValues: true })),
  }));
}
