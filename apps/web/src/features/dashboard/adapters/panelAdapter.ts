import type { AcademicDegreeData, DashboardDataset, EducationLevelData } from "../types";

/** Public, numbers-only response of the statistics panel (`GET /panel/api/public/home`). */
export interface PanelHomeResponse {
  values: Record<string, number>;
  faculties: number;
  updated: string | null;
}

const nf = (n: number) => Math.round(n).toLocaleString("en-US").replace(/,/g, " ");
const pct = (part: number, whole: number) => (whole ? Number(((part / whole) * 100).toFixed(1)) : 0);

/**
 * Puts the panel's real figures over a sample dataset. Anything the panel does not hold
 * (faculty, building and dormitory breakdowns, library, trends) is left exactly as it was.
 * A figure missing from the panel keeps its sample value rather than turning into 0.
 */
export function applyPanelData(base: DashboardDataset, panel: PanelHomeResponse): DashboardDataset {
  const v = panel.values;
  const has = (key: string) => typeof v[key] === "number";
  const kpi = { ...base.kpi };
  if (has("students.total")) kpi.totalStudents = v["students.total"];
  if (panel.faculties > 0) kpi.totalFaculties = panel.faculties;
  if (has("staff.total")) kpi.totalTeachers = v["staff.total"];
  if (panel.updated) kpi.lastUpdated = panel.updated;

  let byLevel: EducationLevelData[] = base.students.byLevel;
  if (has("students.bachelor") && has("students.master")) {
    const whole = v["students.bachelor"] + v["students.master"];
    byLevel = [
      { id: "bachelor", name: "Bakalavriat", count: v["students.bachelor"], percentage: pct(v["students.bachelor"], whole), color: "#3E5BA1" },
      { id: "master", name: "Magistratura", count: v["students.master"], percentage: pct(v["students.master"], whole), color: "#539883" },
    ];
  }

  let byDegree: AcademicDegreeData[] = base.teachersAndResearch.byDegree;
  if (has("staff.total") && has("staff.dsc") && has("staff.phd")) {
    const total = v["staff.total"];
    const none = Math.max(total - v["staff.dsc"] - v["staff.phd"], 0);
    byDegree = [
      { id: "dsc", name: "Fan doktori", count: v["staff.dsc"], percentage: pct(v["staff.dsc"], total), color: "#539883" },
      { id: "phd", name: "Falsafa doktori (fan nomzodi)", count: v["staff.phd"], percentage: pct(v["staff.phd"], total), color: "#3E5BA1" },
      { id: "no_degree", name: "Ilmiy darajasiz", count: none, percentage: pct(none, total), color: "#94A3B8" },
    ];
  }

  const kpiDetails: NonNullable<DashboardDataset["kpiDetails"]> = {};
  const rows = (items: [string, string, string][]) =>
    items.filter(([, key]) => has(key)).map(([label, key, unit]) => ({ label, value: `${nf(v[key])}${unit}` }));
  if (has("students.bachelor") && has("students.master")) {
    kpiDetails.students = {
      subMetrics: rows([["Bakalavr", "students.bachelor", ""], ["Magistr", "students.master", ""], ["Doktorant", "doc.total", ""]]),
    };
  }
  if (has("org.departments")) {
    kpiDetails.faculties = {
      subMetrics: rows([
        ["Kafedralar", "org.departments", " ta"],
        ["Yo'nalishlar", "programs.total", " ta"],
        ["Mutaxassislik", "programs.master", " ta"],
      ]),
    };
  }
  if (has("staff.total")) {
    kpiDetails.teachers = {
      ...(has("sci.potential") && { trendText: `Ilmiy salohiyat: ${Math.round(v["sci.potential"])}%` }),
      subMetrics: rows([["Fan doktori", "staff.dsc", " nafar"], ["Falsafa doktori", "staff.phd", " nafar"], ["Ayollar", "women.total", " nafar"]]),
    };
  }

  return {
    ...base,
    kpi,
    kpiDetails,
    students: { ...base.students, byLevel },
    teachersAndResearch: { ...base.teachersAndResearch, byDegree },
  };
}
