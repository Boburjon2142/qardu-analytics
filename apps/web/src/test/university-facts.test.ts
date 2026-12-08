import { describe, it, expect } from "vitest";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { buildUniversityFacts, factTrends, libraryBreakdown } from "@/features/overview/facts";
import { EN } from "@/i18n/en";
import { formatNumber } from "@/lib/formatters";

const data = getDatasetByPeriod("2024-2025");
const facts = buildUniversityFacts(data, formatNumber);
const value = (label: string) =>
  Object.values(facts)
    .flatMap((group) => group.items)
    .find((item) => item.label === label)?.value;

describe("University facts", () => {
  it("counts research capacity from the staff figures", () => {
    expect(value("Fan doktorlari")).toBe("85");
    expect(value("Professor va dotsentlar")).toBe("420");
    expect(value("Ilmiy darajali o'qituvchilar ulushi")).toBe("44");
  });

  it.each(["2022-2023", "2023-2024", "2024-2025"] as const)("%s: every yearly series ends at the figure shown", (period) => {
    const trends = factTrends(period, (key) => key);
    const shown = Object.values(buildUniversityFacts(getDatasetByPeriod(period), formatNumber)).flatMap((g) => g.items);
    for (const item of shown) {
      // A figure that is unknown has nothing to draw.
      if (item.amount === null) expect(trends[item.label]).toBeUndefined();
      else expect(trends[item.label].items.at(-1)?.count).toBe(item.amount);
    }
  });

  it.each(["2022-2023", "2023-2024", "2024-2025"] as const)("%s: the library types add up to each stock", (period) => {
    const trends = factTrends(period, (key) => key);
    for (const [stock, label] of [["bookStock", "Kitob fondi"], ["electronicResources", "Elektron resurslar"]] as const) {
      const { total, items } = libraryBreakdown(stock, period, (key) => key);
      expect(items.reduce((sum, item) => sum + item.count, 0)).toBe(total);
      expect(trends[label].items.at(-1)?.count).toBe(total);
      expect(items.filter((item) => !(item.name in EN))).toEqual([]);
    }
  });

  it("has an English translation for every label", () => {
    const keys = Object.values(facts).flatMap((group) => [
      group.title,
      ...group.items.flatMap((item) => [item.label, ...(item.unit ? [item.unit] : [])]),
    ]);
    expect(keys.filter((key) => !(key in EN))).toEqual([]);
  });
});
