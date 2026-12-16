import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { allocate } from "./allocate";

/** Student totals the statistics panel publishes. Doctoral students are not part of `total`. */
export interface PanelStudents {
  total: number;
  bachelor: number;
  master: number;
  doctoral: number;
  dual?: number;
  foreign?: number;
  defences?: number;
}

/** The panel only holds the current year; anything else stays sample data. */
export function panelStudents(
  period: ReportingPeriod,
  values: Record<string, number> | undefined
): PanelStudents | undefined {
  const bachelor = values?.["students.bachelor"];
  const master = values?.["students.master"];
  const doctoral = values?.["doc.total"];
  if (period !== "2024-2025" || bachelor === undefined || master === undefined || doctoral === undefined) {
    return undefined;
  }
  return {
    total: bachelor + master,
    bachelor,
    master,
    doctoral,
    dual: values?.["dual.total"],
    foreign: values?.["foreign.total"],
    defences: values?.["def.total"],
  };
}

/**
 * The student figures a page works with: the sample data, or the same proportions brought to the
 * panel's totals. `ratio` is what other sample counts of students are multiplied by.
 */
export function studentFigures(period: ReportingPeriod, panel?: PanelStudents) {
  const data = getDatasetByPeriod(period);
  const { byFaculty, byType, byCourse, byLevel } = data.students;
  if (!panel) {
    return { total: data.kpi.totalStudents, ratio: 1, byFaculty, byType, byCourse, byLevel };
  }
  const fit = <T extends { count: number }>(items: T[]) => {
    const counts = allocate(panel.total, items.map((item) => item.count));
    return items.map((item, i) => ({ ...item, count: counts[i] }));
  };
  return {
    total: panel.total,
    ratio: panel.total / data.kpi.totalStudents,
    byFaculty: fit(byFaculty),
    byType: fit(byType),
    byCourse: fit(byCourse),
    byLevel: byLevel
      .filter((item) => item.id !== "phd")
      .map((item) => ({ ...item, count: item.id === "master" ? panel.master : panel.bachelor })),
  };
}
