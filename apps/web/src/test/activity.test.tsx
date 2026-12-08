import { describe, it, expect } from "vitest";
import { REPORTING_PERIOD_OPTIONS, getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { EDUCATION_MOCK } from "@/data/mocks/education.mock";
import { total, type BuildActivityView } from "@/features/activity/types";
import { buildCultureView, cultureSeries } from "@/features/culture/view";
import { buildEducationView, summarize } from "@/features/education/summary";
import { buildFinanceView, financeSeries } from "@/features/finance/view";
import { buildResearchView, researchSeries } from "@/features/research/view";
import { EN } from "@/i18n/en";
import { translate } from "@/i18n/LanguageProvider";

const periods = REPORTING_PERIOD_OPTIONS.map((o) => o.id);

describe("Activity pages sample data", () => {
  it.each(periods)("%s education breakdowns add up to the same totals", (period) => {
    const { admission, graduation } = EDUCATION_MOCK[period];
    const admitted = total(admission.byLevel);
    expect(total(admission.byFunding)).toBe(admitted);
    expect(total(admission.byType)).toBe(admitted);
    expect(admission.trend.at(-1)?.count).toBe(admitted);
    expect(total(graduation.employment)).toBe(total(graduation.byLevel));
    expect(total(graduation.byField)).toBe(total(graduation.byLevel));
    expect(graduation.trend.at(-1)?.count).toBe(total(graduation.byLevel));
  });

  it("education agrees with the university page for the current year", () => {
    const firstCourse = getDatasetByPeriod("2024-2025").students.byCourse[0].count;
    expect(summarize(EDUCATION_MOCK["2024-2025"]).admitted).toBe(firstCourse);
  });

  it.each(periods)("%s research agrees with its totals and the university page", (period) => {
    const series = researchSeries(period);
    const dataset = getDatasetByPeriod(period);
    expect(series.publicationTrend.at(-1)?.count).toBe(total(series.publications));
    expect(series.projectTrend.at(-1)?.count).toBe(total(series.projects));
    expect(series.propertyTrend.at(-1)?.count).toBe(total(series.intellectualProperty));
    expect(total(series.doctorates)).toBe(dataset.students.byLevel[2].count);
    expect(series.doctorates.every((item) => item.count > 0)).toBe(true);
  });

  it.each(periods)("%s culture and sport breakdowns add up", (period) => {
    const series = cultureSeries(period);
    expect(total(series.medalLevels)).toBe(total(series.medals));
    expect(series.medalTrend.at(-1)?.count).toBe(total(series.medals));
    expect(series.eventTrend.at(-1)?.count).toBe(total(series.events));
    expect(series.sectionTrend.at(-1)?.count).toBe(series.sportSections);
  });

  it.each(periods)("%s finance breakdowns add up", (period) => {
    const series = financeSeries(period);
    expect(series.incomeTrend.at(-1)?.count).toBe(total(series.income));
    expect(series.expenseTrend.at(-1)?.count).toBe(total(series.expenses));
    expect(total(series.investment)).toBe(series.expenses[2].count);
    expect(series.scholarshipTrend.at(-1)?.count).toBe(series.expenses[1].count);
  });

  it.each<[string, BuildActivityView]>([
    ["education", buildEducationView],
    ["research", buildResearchView],
    ["finance", buildFinanceView],
    ["culture and sport", buildCultureView],
  ])("%s has an English entry for every label", (_, buildView) => {
    const missing = new Set<string>();
    const t = (text: string, vars?: Record<string, string | number>) => {
      // Course names, years and "%" need no entry of their own.
      if (/[a-z]/i.test(text) && !/^\d{4}\//.test(text) && !(text in EN)) missing.add(text);
      return translate("en", text, vars);
    };
    periods.forEach((period) => {
      const view = buildView(period, t);
      view.sections.forEach((section) => {
        t(section.title);
        section.charts.forEach((chart) => t(chart.title));
      });
    });

    expect([...missing]).toEqual([]);
  });
});
