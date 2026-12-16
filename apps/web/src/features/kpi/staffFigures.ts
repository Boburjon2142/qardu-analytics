import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { allocate } from "./allocate";

/** Teaching staff totals the statistics panel publishes. */
export interface PanelStaff {
  total: number;
  dsc: number;
  phd: number;
  /** Panel figures by key (`edu.*`, `intern.*`), for the breakdowns the panel also holds. */
  extra?: Record<string, number>;
}

/** The panel only holds the current year; anything else stays sample data. */
export function panelStaff(
  period: ReportingPeriod,
  values: Record<string, number> | undefined
): PanelStaff | undefined {
  const total = values?.["staff.total"];
  const dsc = values?.["staff.dsc"];
  const phd = values?.["staff.phd"];
  if (period !== "2024-2025" || total === undefined || dsc === undefined || phd === undefined) {
    return undefined;
  }
  return { total, dsc, phd, extra: values };
}

/**
 * The staff figures a page works with: the sample data, or the same proportions brought to the
 * panel's totals. `ratio` is what other sample counts of staff are multiplied by.
 */
export function staffFigures(period: ReportingPeriod, panel?: PanelStaff) {
  const data = getDatasetByPeriod(period);
  const { byDegree, byTitle, byFaculty } = data.teachersAndResearch;
  if (!panel) return { total: data.kpi.totalTeachers, ratio: 1, byDegree, byTitle, byFaculty };

  const fit = (whole: number, weights: number[]) => allocate(whole, weights);
  const titles = fit(panel.total, byTitle.map((item) => item.count));
  const members = fit(panel.total, byFaculty.map((f) => f.teacherCount));
  const dsc = fit(panel.dsc, byFaculty.map((f) => f.dscCount));
  const phd = fit(panel.phd, byFaculty.map((f) => f.phdCount));
  const degrees: Record<string, number> = {
    dsc: panel.dsc,
    phd: panel.phd,
    no_degree: Math.max(panel.total - panel.dsc - panel.phd, 0),
  };
  return {
    total: panel.total,
    ratio: panel.total / data.kpi.totalTeachers,
    byDegree: byDegree.map((item) => ({ ...item, count: degrees[item.id] ?? 0 })),
    byTitle: byTitle.map((item, i) => ({ ...item, count: titles[i] })),
    byFaculty: byFaculty.map((f, i) => ({ ...f, teacherCount: members[i], dscCount: dsc[i], phdCount: phd[i] })),
  };
}
