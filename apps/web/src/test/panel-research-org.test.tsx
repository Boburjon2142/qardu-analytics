import { describe, it, expect } from "vitest";
import { total } from "@/features/activity/types";
import { panelOrg } from "@/features/kpi/orgFigures";
import { buildKpiTiles } from "@/features/kpi/tiles";
import { buildKpiSections } from "@/features/kpi/view";
import { panelResearch } from "@/features/research/panel";
import { researchViewWith } from "@/features/research/view";

const identity = (text: string) => text;
const values = {
  "pub.total": 2725, "pub.oak": 1200, "pub.foreign": 1100, "pub.scopus": 215, "pub.wos": 100, "pub.mono": 110,
  "pat.total": 50, "def.total": 340, "doc.total": 96,
  "org.departments": 45, "programs.total": 78, "programs.master": 42,
  "students.bachelor": 13368, "students.master": 920,
  "staff.total": 642, "staff.dsc": 52, "staff.phd": 258,
};

describe("Research page with the panel's totals", () => {
  const view = researchViewWith(panelResearch("2024-2025", values))("2024-2025", identity);
  const chart = (title: string) =>
    view.sections.flatMap((section) => section.charts).find((item) => item.title === title)!;

  it("shows them on the cards and in the charts", () => {
    expect(view.cards.map((card) => card.value)).toEqual([2725, view.cards[1].value, 96, expect.any(Number)]);
    expect(total(chart("Nashrlar turi bo'yicha").items)).toBe(2725);
    expect(chart("Intellektual mulk turlari").items[0].count).toBe(50);
    expect(chart("Himoyalar dinamikasi").items.at(-1)!.count).toBe(340);
    expect(total(chart("Ilmiy darajalar").items)).toBe(642);
  });

  it("leaves earlier years as sample data", () => {
    const earlier = researchViewWith(panelResearch("2024-2025", values))("2023-2024", identity);
    expect(earlier.cards[0].value).not.toBe(2725);
  });
});

describe("Faculties page with the panel's totals", () => {
  const org = panelOrg("2024-2025", values)!;

  it("splits them across the faculties", () => {
    const tiles = buildKpiTiles("faculties", "2024-2025", identity, undefined, undefined, org);
    expect(tiles.map((tile) => tile.value)).toEqual([45, 78, 42]);
    const table = buildKpiSections("faculties", "2024-2025", identity, undefined, undefined, org)[0].table!;
    expect(table.footer!.slice(1, 6)).toEqual(["45", "78", "42", "14 288", "642"]);
  });
});
