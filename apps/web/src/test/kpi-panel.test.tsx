import { describe, it, expect } from "vitest";
import { total } from "@/features/activity/types";
import { panelStudents } from "@/features/kpi/studentFigures";
import { buildKpiTiles } from "@/features/kpi/tiles";
import { buildKpiSections } from "@/features/kpi/view";

const identity = (text: string) => text;
const values = {
  "students.bachelor": 13368,
  "students.master": 920,
  "doc.total": 96,
  "dual.total": 4858,
  "foreign.total": 100,
};

describe("Students page with the panel's totals", () => {
  const panel = panelStudents("2024-2025", values)!;
  const sections = buildKpiSections("students", "2024-2025", identity, panel);
  const charts = sections.flatMap((section) => section.charts);
  const chart = (title: string) => charts.find((item) => item.title === title)!;

  it("uses them for the tiles, leaving doctoral students out of the headline", () => {
    expect(panel.total).toBe(14288);
    const tiles = buildKpiTiles("students", "2024-2025", identity, panel);
    expect(tiles.map((tile) => tile.value)).toEqual([13368, 920, 96]);
  });

  it("splits the same totals in every breakdown", () => {
    for (const title of ["Talabalar jinsi bo'yicha", "Ta'lim shakli kesimida", "Kurslar kesimida", "Talabalar hududlar kesimida"]) {
      expect(total(chart(title).items)).toBe(14288);
    }
    expect(total(chart("Dual ta'lim talabalari fakultetlar kesimida").items)).toBe(4858);
    expect(total(chart("Xorijiy talabalar").items)).toBe(100);
    expect(chart("Talabalar hududlar kesimida").items.at(-1)!.count).toBe(100);
    const table = sections.find((section) => section.table)!.table!;
    expect(table.columns).toHaveLength(4);
    expect(table.footer).toEqual(["Jami", "13 368", "920", "14 288"]);
  });

  it("keeps the sample figures for earlier years and without the panel", () => {
    expect(panelStudents("2023-2024", values)).toBeUndefined();
    expect(panelStudents("2024-2025", undefined)).toBeUndefined();
  });
});
