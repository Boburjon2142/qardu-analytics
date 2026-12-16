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

  it("adds the panel's educational-staff and internship breakdowns without small groups", () => {
    const extra = {
      ...values,
      "edu.tutor": 47, "edu.vice": 12, "edu.ped": 10, "edu.shield": 4, "edu.psy": 2, "edu.ins": 2,
      "intern.total": 263, "intern.ey": 8, "intern.fb": 5, "intern.ag": 10,
    };
    const withExtra = buildKpiSections("teachers", "2024-2025", identity, undefined, panelStaff("2024-2025", extra)!)
      .flatMap((section) => section.charts);
    const edu = withExtra.find((item) => item.title === "Tarbiyaviy ishlar xodimlari")!;
    const interns = withExtra.find((item) => item.title === "Xorijiy ilmiy stajirovkalar")!;
    expect(total(edu.items)).toBe(77);
    expect(total(interns.items)).toBe(23);
    for (const item of [...edu.items, ...interns.items]) expect(item.count).toBeGreaterThanOrEqual(10);
    expect(charts.some((item) => item.title === "Tarbiyaviy ishlar xodimlari")).toBe(false);
  });

  it("keeps the sample figures for earlier years", () => {
    expect(panelStaff("2023-2024", values)).toBeUndefined();
  });
});
