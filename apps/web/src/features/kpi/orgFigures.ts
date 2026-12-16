import { DEPARTMENTS, DIRECTIONS, SPECIALITIES } from "@/data/mocks/kpi-detail.mock";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { allocate } from "./allocate";
import { panelStaff, type PanelStaff } from "./staffFigures";
import { panelStudents, type PanelStudents } from "./studentFigures";

/** Totals the statistics panel publishes about the faculties. */
export interface PanelOrg {
  departments: number;
  directions: number;
  specialities: number;
  students?: PanelStudents;
  staff?: PanelStaff;
}

export function panelOrg(period: ReportingPeriod, values: Record<string, number> | undefined): PanelOrg | undefined {
  const departments = values?.["org.departments"];
  const directions = values?.["programs.total"];
  const specialities = values?.["programs.master"];
  if (period !== "2024-2025" || departments === undefined || directions === undefined || specialities === undefined) {
    return undefined;
  }
  return {
    departments,
    directions,
    specialities,
    students: panelStudents(period, values),
    staff: panelStaff(period, values),
  };
}

/** Departments, programmes and specialities of each faculty, brought to the panel's totals. */
export function orgFigures(panel?: PanelOrg) {
  const fit = (table: Record<string, number>, whole: number | undefined): Record<string, number> => {
    if (whole === undefined) return table;
    const ids = Object.keys(table);
    const parts = allocate(whole, ids.map((id) => table[id]));
    return Object.fromEntries(ids.map((id, i) => [id, parts[i]]));
  };
  return {
    departments: fit(DEPARTMENTS, panel?.departments),
    directions: fit(DIRECTIONS, panel?.directions),
    specialities: fit(SPECIALITIES, panel?.specialities),
  };
}
