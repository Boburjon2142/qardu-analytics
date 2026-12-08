import { describe, it, expect } from "vitest";
import { REPORTING_PERIOD_OPTIONS, getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { total } from "@/features/activity/types";
import {
  buildOverviewCharts,
  buildSectionSummaries,
  buildStudentProfile,
  overviewSeries,
} from "@/features/overview/view";
import { EN } from "@/i18n/en";
import { translate } from "@/i18n/LanguageProvider";

const periods = REPORTING_PERIOD_OPTIONS.map((o) => o.id);

describe("University page overview", () => {
  it.each(periods)("%s breakdowns agree with the headline totals", (period) => {
    const series = overviewSeries(period);
    const { totalStudents, totalTeachers } = getDatasetByPeriod(period).kpi;
    expect(series.studentTrend.at(-1)?.count).toBe(totalStudents);
    expect(series.staffTrend.at(-1)?.count).toBe(totalTeachers);
    for (const items of [series.gender, series.funding, series.language, series.region]) {
      expect(total(items)).toBe(totalStudents);
      expect(items.every((item) => item.count > 0)).toBe(true);
    }
    expect(total(series.districts)).toBe(series.region[0].count);
  });

  it.each(periods)("%s section summaries link to the four pages", (period) => {
    const sections = buildSectionSummaries(period, (text) => text);
    expect(sections.map((s) => s.href)).toEqual([
      "/oquv-faoliyati",
      "/ilmiy-faoliyat",
      "/manaviyat-va-sport",
      "/moliyaviy-faoliyat",
    ]);
    expect(sections.every((s) => s.rows.length === 3)).toBe(true);
  });

  it("has an English entry for every label", () => {
    const missing = new Set<string>();
    const t = (text: string, vars?: Record<string, string | number>) => {
      if (/[a-z]/i.test(text) && !/^\d{4}\//.test(text) && !(text in EN)) missing.add(text);
      return translate("en", text, vars);
    };
    const { trends } = buildOverviewCharts("2024-2025", t);
    const { portrait, geography } = buildStudentProfile("2024-2025", t);
    [...trends, ...portrait, ...geography].forEach((chart) => t(chart.title));
    buildSectionSummaries("2024-2025", t);
    ["Bo'limlar bo'yicha qisqacha", "Batafsil", "Talabalar portreti", "Talabalar geografiyasi"].forEach((s) => t(s));

    expect([...missing]).toEqual([]);
  });
});
