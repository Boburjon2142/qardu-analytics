import { describe, it, expect } from "vitest";
import { total } from "@/features/activity/types";
import { panelStaff } from "@/features/kpi/staffFigures";
import { buildKpiTiles } from "@/features/kpi/tiles";
import { buildKpiSections } from "@/features/kpi/view";

const identity = (text: string) => text;
const values = { "staff.total": 642, "staff.dsc": 52, "staff.phd": 258 };

describe("Staff page with the panel's totals", () => {
  const panel = panelStaff("2024-2025", values)!;
  const sections = buildKpiSections("teachers", "2024-2025", identity, undefined, panel);
  const charts = sections.flatMap((section) => section.charts);
  const chart = (title: string) => charts.find((item) => item.title === title)!;
  const tiles = buildKpiTiles("teachers", "2024-2025", identity, undefined, panel);

  it("uses them for the tiles and the year's scientific share", () => {
    expect(tiles.slice(0, 2).map((tile) => tile.value)).toEqual([52, 258]);
    expect(chart("Ilmiy darajali o'qituvchilar ulushi (yillar bo'yicha)").items.at(-1)!.count).toBe(48.3);
  });

  it("splits the same headcount everywhere", () => {
    for (const title of ["Bandlik turi bo'yicha", "Yosh guruhlari bo'yicha", "Ish staji bo'yicha"]) {
      expect(total(chart(title).items)).toBe(642);
    }
    const movement = chart("O'qituvchilar soni yil davomida qanday o'zgardi").items;
    expect(movement.at(-1)!.count).toBe(642);
    expect(total(movement.slice(0, -1))).toBe(642);
  });

  it("keeps small groups of doctors of science out of sight", () => {
    tiles[0].charts.forEach((item) => item.items.forEach((row) => expect(row.count).toBeGreaterThanOrEqual(10)));
  });

  it("keeps the sample figures for earlier years", () => {
    expect(panelStaff("2023-2024", values)).toBeUndefined();
  });
});
