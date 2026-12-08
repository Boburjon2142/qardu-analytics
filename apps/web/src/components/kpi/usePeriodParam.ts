import { useEffect, useState } from "react";
import { REPORTING_PERIOD_OPTIONS } from "@/data/mocks/dashboard.mock";
import type { ReportingPeriod } from "@/features/dashboard/types";

const DEFAULT: ReportingPeriod = "2024-2025";

/** Keeps the chosen year when moving between a headline page and its tile pages. */
export const withPeriod = (path: string, period: ReportingPeriod) =>
  period === DEFAULT ? path : `${path}?yil=${period}`;

/** The reporting year, taken from `?yil=` after mount (the pages are prerendered without it). */
export function usePeriodParam() {
  const [period, setPeriod] = useState<ReportingPeriod>(DEFAULT);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("yil");
    const known = REPORTING_PERIOD_OPTIONS.find((option) => option.id === value);
    if (known) setPeriod(known.id);
  }, []);

  const choose = (next: ReportingPeriod) => {
    setPeriod(next);
    window.history.replaceState(null, "", withPeriod(window.location.pathname, next));
  };

  return [period, choose] as const;
}
