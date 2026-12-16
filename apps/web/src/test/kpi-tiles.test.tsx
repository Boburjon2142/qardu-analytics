import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { KpiDetailPage } from "@/components/kpi/KpiDetailPage";
import { KpiTilePage } from "@/components/kpi/KpiTilePage";
import { withPeriod } from "@/components/kpi/usePeriodParam";
import { REPORTING_PERIOD_OPTIONS } from "@/data/mocks/dashboard.mock";
import { total } from "@/features/activity/types";
import { KPI_CARDS } from "@/features/dashboard/kpiCards";
import { buildKpiTiles } from "@/features/kpi/tiles";
import { EN } from "@/i18n/en";
import { LanguageProvider } from "@/i18n/LanguageProvider";

vi.mock("next/navigation", () => ({ usePathname: () => "/korsatkichlar/talabalar" }));

// The pages are checked on sample data; the panel is not reachable here.
vi.mock("@/features/dashboard/hooks/usePanelHome", () => ({ usePanelHome: () => ({ data: null }) }));

const identity = (text: string) => text;
const periods = REPORTING_PERIOD_OPTIONS.map((o) => o.id);
const ids = KPI_CARDS.map((card) => card.id);

describe("Tile details of the headline pages", () => {
  it("the current year matches the figures printed on the university page cards", () => {
    for (const card of KPI_CARDS) {
      const values = buildKpiTiles(card.id, "2024-2025", identity).map((tile) => tile.value);
      expect(values).toEqual(card.subMetrics.map((m) => Number(m.value.replace(/\D/g, ""))));
    }
  });

  it.each(periods)("%s: every split of a headcount adds up to the tile value", (period) => {
    for (const id of ids) {
      for (const tile of buildKpiTiles(id, period, identity)) {
        const parts = tile.charts.filter(
          (c) => c.unit !== "talaba" && c.title !== "Himoyalar dinamikasi"
        );
        parts.forEach((c) => expect([c.title, total(c.items)]).toEqual([c.title, tile.value]));
      }
    }
  });

  it.each(periods)("%s: no group of people is smaller than 10", (period) => {
    for (const id of ids) {
      for (const c of buildKpiTiles(id, period, identity).flatMap((tile) => tile.charts)) {
        if (c.unit === "nafar") c.items.forEach((i) => expect([c.title, i.name, i.count >= 10]).toEqual([c.title, i.name, true]));
      }
    }
  });

  it("every label has an English translation", () => {
    const missing = new Set<string>();
    const t = (key: string) => {
      if (!(key in EN) && !/^[\d\s–./,%+−-]*$/.test(key)) missing.add(key);
      return EN[key] ?? key;
    };
    for (const id of ids) {
      buildKpiTiles(id, "2024-2025", t)
        .flatMap((tile) => tile.charts)
        .forEach((c) => {
          t(c.title);
          t(c.description!);
        });
    }
    expect([...missing]).toEqual([]);
  });

  it("each tile links to its own page", () => {
    render(
      <LanguageProvider>
        <KpiDetailPage id="students" />
      </LanguageProvider>
    );
    expect(screen.getByRole("link", { name: /^Magistr:/ })).toHaveAttribute("href", "/korsatkichlar/talabalar/magistr");
  });

  it("a tile page shows its figure, its charts and the way back", () => {
    render(
      <LanguageProvider>
        <KpiTilePage id="students" slug="magistr" />
      </LanguageProvider>
    );
    expect(screen.getByText("Magistrantlar fakultetlar bo'yicha")).toBeInTheDocument();
    expect(screen.getAllByText("2 050").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Talabalar" })).toHaveAttribute("href", "/korsatkichlar/talabalar");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("the chosen year travels with the link", () => {
    expect(withPeriod("/a", "2024-2025")).toBe("/a");
    expect(withPeriod("/a", "2022-2023")).toBe("/a?yil=2022-2023");
  });
});
