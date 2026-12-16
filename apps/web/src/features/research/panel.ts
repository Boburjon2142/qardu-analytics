import type { ReportingPeriod } from "@/features/dashboard/types";
import { panelStaff, type PanelStaff } from "@/features/kpi/staffFigures";

/** Research totals the statistics panel publishes. */
export interface PanelResearch {
  oak: number;
  foreign: number;
  scopus: number;
  wos: number;
  monographs: number;
  patents: number;
  defences: number;
  doctoral: number;
  /** Teaching staff, for the titles and degrees shown on the page. */
  staff?: PanelStaff;
}

const KEYS = {
  oak: "pub.oak",
  foreign: "pub.foreign",
  scopus: "pub.scopus",
  wos: "pub.wos",
  monographs: "pub.mono",
  patents: "pat.total",
  defences: "def.total",
  doctoral: "doc.total",
} as const;

/** The panel only holds the current year; anything else, or a missing figure, stays sample data. */
export function panelResearch(
  period: ReportingPeriod,
  values: Record<string, number> | undefined
): PanelResearch | undefined {
  if (period !== "2024-2025" || !values) return undefined;
  const entries = Object.entries(KEYS).map(([name, key]) => [name, values[key]]);
  if (entries.some(([, value]) => value === undefined)) return undefined;
  return { ...(Object.fromEntries(entries) as Omit<PanelResearch, "staff">), staff: panelStaff(period, values) };
}
