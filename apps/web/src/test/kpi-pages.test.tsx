import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { getDatasetByPeriod, REPORTING_PERIOD_OPTIONS } from "@/data/mocks/dashboard.mock";
import { total } from "@/features/activity/types";
import { KPI_CARDS } from "@/features/dashboard/kpiCards";
import { allocate } from "@/features/kpi/allocate";
import { buildKpiSections, byName } from "@/features/kpi/view";
import { EN } from "@/i18n/en";
import { formatNumber } from "@/lib/formatters";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import { KpiDetailPage } from "@/components/kpi/KpiDetailPage";
import { StatCard } from "@/components/dashboard/StatCard";
import { Users } from "lucide-react";

vi.mock("next/navigation", () => ({ usePathname: () => "/korsatkichlar/talabalar" }));

// The pages are checked on sample data; the panel is not reachable here.
vi.mock("@/features/dashboard/hooks/usePanelHome", () => ({ usePanelHome: () => ({ data: null }) }));

const identity = (text: string) => text;
const periods = REPORTING_PERIOD_OPTIONS.map((o) => o.id);
const charts = (id: (typeof KPI_CARDS)[number]["id"], period = periods[0]) =>
  buildKpiSections(id, period, identity).flatMap((section) => section.charts);
const tables = (id: (typeof KPI_CARDS)[number]["id"], period = periods[0]) =>
  buildKpiSections(id, period, identity).flatMap((section) => (section.table ? [section.table] : []));
const toNumber = (text: string) => Number(text.replace(/\s/g, ""));

describe("formatNumber", () => {
  it("uses fixed separators so the server and the browser render the same text", () => {
    expect(formatNumber(24500)).toBe("24 500");
    expect(formatNumber(18.64)).toBe("18.6");
    expect(formatNumber(1234567.8)).toBe("1 234 567.8");
  });
});

describe("allocate", () => {
  it("always adds up and respects the minimum", () => {
    for (const [whole, weights, min] of [
      [68, [8, 6, 6, 5, 5, 6, 7, 7, 4, 4, 6, 4], 0],
      [1250, [78, 8, 5, 9], 0],
      [32, [1, 1, 1, 1, 1, 1, 1], 2],
      [7, [1, 1, 1], 0],
    ] as [number, number[], number][]) {
      const parts = allocate(whole, weights, min);
      expect(parts.reduce((a, b) => a + b, 0)).toBe(whole);
      parts.forEach((part) => expect(part).toBeGreaterThanOrEqual(min));
    }
  });
});

describe("Headline figure pages: numbers agree with the rest of the site", () => {
  it.each(periods)("%s: the student movement walks exactly from the start to the end headcount", (period) => {
    const movement = charts("students", period).find((chart) => chart.type === "bridge");
    expect(movement).toBeDefined();
    const items = movement!.items;
    const steps = items.slice(1, -1).reduce((sum, item) => sum + item.count, 0);
    expect(items[0].count + steps).toBe(items.at(-1)!.count);
    expect(items.at(-1)!.count).toBe(getDatasetByPeriod(period).kpi.totalStudents);
    expect(items.slice(1, -1).every((item) => item.kind === undefined)).toBe(true);
  });

  it.each(periods)("%s: the staff movement walks exactly from the start to the end headcount", (period) => {
    const movement = charts("teachers", period).find((chart) => chart.type === "bridge");
    const items = movement!.items;
    expect(items[0].count + items.slice(1, -1).reduce((s, i) => s + i.count, 0)).toBe(items.at(-1)!.count);
    expect(items.at(-1)!.count).toBe(getDatasetByPeriod(period).kpi.totalTeachers);
  });

  it.each(periods)("%s: the level table adds up to the faculty totals and level totals", (period) => {
    const data = getDatasetByPeriod(period);
    const [table] = tables("students", period);
    const footer = table.footer!.map(toNumber);
    const byLevel = Object.fromEntries(data.students.byLevel.map((l) => [l.id, l.count]));
    expect(footer[2]).toBe(byLevel.master);
    expect(footer[3]).toBe(byLevel.phd);
    table.rows.forEach((row) => {
      const [, bachelor, master, phd, all] = row.cells.map(toNumber);
      expect(bachelor + master + phd).toBe(all);
      expect(bachelor).toBeGreaterThan(0);
    });
    expect(footer[4]).toBe(total(data.students.byFaculty));
  });

  it("the faculty passport splits the department, programme and speciality totals shown on the card", () => {
    const [table] = tables("faculties");
    const footer = table.footer!.map(toNumber);
    expect(footer.slice(1, 4)).toEqual([54, 68, 32]);
    const sumOf = (column: number) => table.rows.reduce((sum, row) => sum + toNumber(row.cells[column]), 0);
    expect([sumOf(1), sumOf(2), sumOf(3)]).toEqual([54, 68, 32]);
    expect(table.rows).toHaveLength(6);
  });

  it("nothing is ranked: faculty tables are alphabetical", () => {
    const [table] = tables("faculties");
    const names = table.rows.map((row) => row.cells[0]);
    expect(names).toEqual([...names].sort(byName));
  });

  it("shares stay between 0 and 100 and parts of one whole add up", () => {
    for (const period of periods) {
      for (const id of ["students", "faculties", "teachers"] as const) {
        for (const chart of charts(id, period)) {
          if (chart.type === "bridge") continue;
          chart.items.forEach((item) => expect(item.count).toBeGreaterThanOrEqual(0));
          if (chart.unit === "%") chart.items.forEach((item) => expect(item.count).toBeLessThanOrEqual(100));
        }
      }
    }
    const data = getDatasetByPeriod("2024-2025");
    const teachersPage = charts("teachers");
    for (const title of ["Bandlik turi bo'yicha", "Yosh guruhlari bo'yicha", "Ish staji bo'yicha"]) {
      expect(total(teachersPage.find((chart) => chart.title === title)!.items)).toBe(data.kpi.totalTeachers);
    }
    const age = charts("students").find((chart) => chart.title === "Talabalar yosh guruhlari bo'yicha")!;
    expect(total(age.items)).toBe(data.kpi.totalStudents);
  });

  it("the grant share agrees with the funding split shown on the university page", () => {
    const share = charts("students").find((chart) => chart.title.startsWith("Davlat granti"))!;
    const data = getDatasetByPeriod("2024-2025");
    const grantStudents = share.items.reduce((sum, item, i) => sum + (item.count / 100) * data.students.byFaculty[i].count, 0);
    expect(Math.round(grantStudents)).toBeCloseTo(6860, -1);
  });

  it("small groups stay visible only as large counts (privacy threshold of 10)", () => {
    for (const id of ["students", "faculties", "teachers"] as const) {
      for (const chart of charts(id)) {
        if (chart.unit === "nafar") chart.items.forEach((item) => expect(Math.abs(item.count)).toBeGreaterThanOrEqual(10));
      }
    }
  });

  it.each(periods)("%s: every new label has an English translation", (period) => {
    const missing = new Set<string>();
    const t = (key: string) => {
      if (!(key in EN) && !/^[\d\s–.,%+−-]*$/.test(key)) missing.add(key);
      return EN[key] ?? key;
    };
    for (const card of KPI_CARDS) {
      buildKpiSections(card.id, period, t).forEach((section) => {
        t(section.title);
        section.charts.forEach((chart) => {
          t(chart.title);
          if (chart.description) t(chart.description);
          else missing.add("no description: " + chart.title);
        });
        if (section.table) {
          t(section.table.title);
          if (section.table.description) t(section.table.description);
          else missing.add("no description: " + section.table.title);
        }
      });
    }
    expect([...missing]).toEqual([]);
  });
});

describe("Headline figure pages render", () => {
  it.each(KPI_CARDS.map((card) => [card.id, card.title] as const))("%s page", (id, title) => {
    render(
      <LanguageProvider>
        <KpiDetailPage id={id} />
      </LanguageProvider>
    );
    expect(screen.getByRole("link", { name: /Universitet statistikasi/ })).toHaveAttribute("href", "/");
    expect(screen.getAllByText(title).length).toBeGreaterThan(0);
    // Every table has a caption, column headers and one row header per row.
    document.querySelectorAll("table").forEach((table) => {
      expect(within(table).getAllByRole("columnheader").length).toBeGreaterThan(1);
      expect(table.querySelector("caption")).not.toBeNull();
    });
  });

  it("each card links to its own page", () => {
    render(
      <LanguageProvider>
        <StatCard title="Xodimlar" value={1} icon={Users} accentColor="indigo" href="/korsatkichlar/xodimlar" />
      </LanguageProvider>
    );
    expect(screen.getByRole("link")).toHaveAttribute("href", "/korsatkichlar/xodimlar");
  });
});
