import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { EDUCATION_MOCK } from "@/data/mocks/education.mock";
import {
  ACCREDITATION_END,
  AREA_PER_STUDENT,
  COURSE_ATTRITION_WEIGHT,
  DEPARTMENTS,
  DIRECTIONS,
  DOCTORAL_WEIGHT,
  EMPLOYMENT_TYPE,
  GRANT_WEIGHT,
  LEAVE_REASONS,
  MASTER_WEIGHT,
  SCIENTIFIC_SHARE_EARLY_YEARS,
  SOCIAL_GROUPS,
  SPECIALITIES,
  STAFF_AGE,
  STAFF_LEAVER_RATE,
  STAFF_TENURE,
  STUDENT_AGE,
  STUDENT_ATTRITION_RATE,
  TRAINING,
} from "@/data/mocks/kpi-detail.mock";
import { STAFF_HEADCOUNT, STUDENT_HEADCOUNT } from "@/data/mocks/overview.mock";
import { total, yearTrend, type ActivityChart, type NamedCount } from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { summarize } from "@/features/education/summary";
import { YEARS_UNTIL, buildStudentProfile, overviewSeries } from "@/features/overview/view";
import type { TFunction } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";
import type { KpiCardConfig } from "@/features/dashboard/kpiCards";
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

function students(period: ReportingPeriod, t: TFunction): KpiSection[] {
  const data = getDatasetByPeriod(period);
  const { byFaculty, byCourse } = data.students;
  const years = YEARS_UNTIL[period];
  const headcount = data.kpi.totalStudents;
  const start = STUDENT_HEADCOUNT[years - 2];
  const education = EDUCATION_MOCK[period];
  const admitted = summarize(education).admitted;
  const graduates = total(education.graduation.byLevel);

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

  const { bachelors, masters, doctoral } = levelsByFaculty(period);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

  const byLevelTable: KpiTable = {
    title: "Fakultetlar bo'yicha talabalar soni",
    description: "Har bir fakultetda bakalavriat, magistratura va doktoranturada necha talaba o'qiydi.",
    accent: "blue",
    columns: [
      { label: t("Fakultet"), numeric: false },
      { label: t("Bakalavriat"), numeric: true },
      { label: t("Magistratura"), numeric: true },
      { label: t("Doktorantura"), numeric: true },
      { label: t("Jami"), numeric: true },
    ],
    rows: byFaculty.map((f, i) => ({
      id: f.id,
      cells: [t(f.name), num(bachelors[i]), num(masters[i]), num(doctoral[i]), num(f.count)],
    })),
    footer: [t("Jami"), num(sum(bachelors)), num(sum(masters)), num(sum(doctoral)), num(sum(byFaculty.map((f) => f.count)))],
  };

  const grants = allocate(overviewSeries(period).funding[0].count, byFaculty.map((f) => f.count * (GRANT_WEIGHT[f.id] ?? 1)));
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

  const profile = buildStudentProfile(period, t);
  const described = (charts: ActivityChart[]) =>
    charts.map((chart) => ({ ...chart, description: PROFILE_DESCRIPTIONS[chart.title] }));

  const level: ActivityChart = {
    type: "donut",
    title: "Talabalar soni ta'lim darajasi kesimida",
    description: "Bakalavriat, magistratura va doktoranturada o'qiyotgan talabalar soni.",
    unit: "nafar",
    accent: "blue",
    items: data.students.byLevel.map((item) => ({ ...item, name: t(item.name) })),
  };

  const inOrder = (title: string, description: string, items: NamedCount[], color: string): ActivityChart => ({
    type: "hbars",
    title,
    description,
    unit: "nafar",
    accent: "blue",
    color,
    keepOrder: true,
    items: items.map((item) => ({ ...item, name: t(item.name), color: undefined })),
  });
  const forms = [
    inOrder("Ta'lim turi kesimida", "Kunduzgi, sirtqi, kechki va masofaviy ta'limda o'qiyotgan talabalar soni.", data.students.byType, "#3E5BA1"),
    inOrder("Kurslar kesimida", "Har bir kursda o'qiyotgan talabalar soni.", byCourse, "#5C61A2"),
  ];

  return [
    { title: "Kontingent harakati", charts: [movement, attritionShare] },
    { title: "Fakultetlar bo'yicha talabalar soni", table: byLevelTable, charts: [] },
    { title: "Ta'lim shakllari va kurslar tahlili", charts: forms },
    { title: "Talabalar tarkibi", charts: [level, grantShare, age, social] },
    { title: "Talabalar portreti", charts: described(profile.portrait), columns: 3 },
    { title: "Talabalar geografiyasi", charts: described(profile.geography) },
  ];
}

/** Students of each faculty split by education level, in the order of `students.byFaculty`. */
export function levelsByFaculty(period: ReportingPeriod) {
  const { byFaculty, byLevel } = getDatasetByPeriod(period).students;
  const level = (id: string) => byLevel.find((item) => item.id === id)?.count ?? 0;
  const masters = allocate(level("master"), byFaculty.map((f) => f.count * (MASTER_WEIGHT[f.id] ?? 1)));
  const doctoral = allocate(level("phd"), byFaculty.map((f) => f.count * (DOCTORAL_WEIGHT[f.id] ?? 1)));
  const bachelors = byFaculty.map((f, i) => f.count - masters[i] - doctoral[i]);
  return { bachelors, masters, doctoral };
}

function faculties(period: ReportingPeriod, t: TFunction): KpiSection[] {
  const data = getDatasetByPeriod(period);
  const { byFaculty } = data.students;
  const teachers = data.teachersAndResearch.byFaculty;
  const years = YEARS_UNTIL[period];
  const alphabetical = [...byFaculty].sort((a, b) => byName(t(a.name), t(b.name)));

  const teacherCount = (id: string) => teachers.find((f) => f.id === id)?.teacherCount ?? 0;
  // The per-faculty degree counts are not scaled with the period, so they are fitted to its totals.
  const withDegree = data.teachersAndResearch.byDegree.filter((d) => d.id !== "no_degree").reduce((a, d) => a + d.count, 0);
  const facultyDegrees = teachers.reduce((a, f) => a + f.dscCount + f.phdCount, 0);
  const degreeCount = (id: string) => {
    const f = teachers.find((item) => item.id === id);
    return f ? ((f.dscCount + f.phdCount) * withDegree) / facultyDegrees : 0;
  };

  const grants = allocate(overviewSeries(period).funding[0].count, byFaculty.map((f) => f.count * (GRANT_WEIGHT[f.id] ?? 1)));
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
    items: yearTrend(
      STUDENT_HEADCOUNT.map((value, i) => Number((value / STAFF_HEADCOUNT[i]).toFixed(1))),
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

function teachers(period: ReportingPeriod, t: TFunction): KpiSection[] {
  const data = getDatasetByPeriod(period);
  const years = YEARS_UNTIL[period];
  const headcount = data.kpi.totalTeachers;
  const start = STAFF_HEADCOUNT[years - 2];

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
    const { teachersAndResearch, kpi } = getDatasetByPeriod(p);
    const doctors = teachersAndResearch.byDegree.filter((d) => d.id !== "no_degree").reduce((a, d) => a + d.count, 0);
    return percent(doctors, kpi.totalTeachers);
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

  const members = data.teachersAndResearch.byFaculty;
  const withDegree = data.teachersAndResearch.byDegree.filter((d) => d.id !== "no_degree").reduce((a, d) => a + d.count, 0);
  const facultyDegrees = members.reduce((a, f) => a + f.dscCount + f.phdCount, 0);
  const names = new Map(data.students.byFaculty.map((f) => [f.id, f.name]));
  const byFaculty: ActivityChart = {
    type: "hbars",
    title: "Ilmiy darajali o'qituvchilar ulushi fakultetlar bo'yicha",
    description: "Har bir fakultet o'qituvchilarining necha foizi fan doktori yoki falsafa doktori darajasiga ega.",
    unit: "%",
    accent: "indigo",
    color: "#5C61A2",
    items: [...members]
      .sort((a, b) => byName(t(names.get(a.id) ?? a.facultyName), t(names.get(b.id) ?? b.facultyName)))
      .map((f) =>
        row(
          f.id,
          t(names.get(f.id) ?? f.facultyName),
          percent(((f.dscCount + f.phdCount) * withDegree) / facultyDegrees, f.teacherCount)
        )
      ),
  };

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
        byFaculty,
      ],
    },
  ];
}

/** Detail blocks of one headline card, for the selected reporting period. */
export function buildKpiSections(id: KpiPageId, period: ReportingPeriod, t: TFunction): KpiSection[] {
  const sections = id === "students" ? students(period, t) : id === "faculties" ? faculties(period, t) : teachers(period, t);
  // The values are written on the bars, so nobody has to read them off an axis.
  return sections.map((section) => ({
    ...section,
    charts: section.charts.map((chart) => ({ ...chart, showValues: true })),
  }));
}
