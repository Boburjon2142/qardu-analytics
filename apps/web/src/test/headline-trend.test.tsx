import React from "react";
import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Users } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { HeadlineTrend } from "@/components/overview/HeadlineTrend";
import { REPORTING_PERIOD_OPTIONS, getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { FLOW_WEIGHTS } from "@/data/mocks/months.mock";
import { cardTrends, tileTrends } from "@/features/activity/cardTrends";
import { buildCultureView } from "@/features/culture/view";
import { buildEducationView } from "@/features/education/summary";
import { buildFinanceView } from "@/features/finance/view";
import { buildKpiTiles } from "@/features/kpi/tiles";
import { buildResearchView } from "@/features/research/view";
import { KPI_CARDS } from "@/features/dashboard/kpiCards";
import { buildHeadlineTrends, headlineNote } from "@/features/overview/view";
import { translate } from "@/i18n/LanguageProvider";
import { EN } from "@/i18n/en";

const t = (text: string) => text;

describe("Headline card trend", () => {
  it.each(REPORTING_PERIOD_OPTIONS.map((o) => o.id))("%s series end at the card totals", (period) => {
    const trends = buildHeadlineTrends(period, t);
    const kpi = getDatasetByPeriod(period).kpi;
    expect(trends.students.items.at(-1)?.count).toBe(kpi.totalStudents);
    expect(trends.faculties.items.at(-1)?.count).toBe(kpi.totalFaculties);
    expect(trends.teachers.items.at(-1)?.count).toBe(kpi.totalTeachers);
  });

  it("opens the detailed dialog without being part of the card link", () => {
    const chart = buildHeadlineTrends("2024-2025", t).students;
    render(
      <StatCard
        title="Talabalar"
        value={24500}
        icon={Users}
        accentColor="blue"
        href="/korsatkichlar/talabalar"
        corner={<HeadlineTrend chart={chart} />}
      />
    );
    const button = screen.getByRole("button", { name: "Talabalar soni dinamikasi: ↑ +7.5%" });
    expect(button.closest("a")).toBeNull();

    fireEvent.click(button);
    const dialog = screen.getByRole("dialog");
    const rows = within(within(dialog).getByRole("table")).getAllByRole("row");
    expect(rows).toHaveLength(6);
    expect(rows[1]).toHaveTextContent("2024/2524 500+1 700↑ +7.5%");
    expect(rows[5]).toHaveTextContent("2020/2117 200——");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["2022-2023", "+9.1% o'sish"],
    ["2023-2024", "+11.8% o'sish"],
    ["2024-2025", "+7.5% o'sish"],
  ] as const)("%s students' remark is the computed growth", (period, note) => {
    const students = KPI_CARDS.find((card) => card.id === "students")!;
    expect(headlineNote(students, period, (text, vars) => translate("uz", text, vars))).toBe(note);
  });

  it.each(REPORTING_PERIOD_OPTIONS.map((o) => o.id))("%s every card has a series ending at its figure", (period) => {
    for (const build of [buildEducationView, buildResearchView, buildCultureView, buildFinanceView]) {
      const trends = cardTrends(build, period);
      const view = build(period, t);
      for (const card of view.cards) {
        expect(trends[card.id].items.length).toBeGreaterThanOrEqual(3);
        expect(trends[card.id].items.at(-1)?.count).toBe(card.value);
        expect(EN).toHaveProperty([trends[card.id].title]);
      }
      // A card chart must not contradict the chart of the same name further down the page.
      for (const chart of view.sections.flatMap((section) => section.charts)) {
        const same = Object.values(trends).find((trend) => trend.title === chart.title);
        if (same) expect(same.items.map((i) => i.count)).toEqual(chart.items.map((i) => i.count));
      }
    }
    for (const id of ["students", "faculties", "teachers"] as const) {
      const trends = tileTrends(id, "blue", period, t);
      for (const tile of buildKpiTiles(id, period, t)) {
        expect(trends[tile.slug].items.at(-1)?.count).toBe(tile.value);
      }
    }
  });

  it.each(REPORTING_PERIOD_OPTIONS.map((o) => o.id))("%s months agree with the year's figure", (period) => {
    const charts = [
      ...Object.entries(buildHeadlineTrends(period, t)),
      ...[buildEducationView, buildResearchView, buildCultureView, buildFinanceView].flatMap((build) =>
        Object.entries(cardTrends(build, period))
      ),
      ...(["students", "faculties", "teachers"] as const).flatMap((id) =>
        Object.entries(tileTrends(id, "blue", period, t))
      ),
    ];
    for (const [key, chart] of charts) {
      const year = chart.items.at(-1)!.count;
      const months = chart.months!.map((m) => m.count);
      const sum = months.reduce((a, b) => a + b, 0);
      expect(months.every((m) => Number.isInteger(m) && m >= 0)).toBe(true);
      if (chart.unit === "%") expect(Math.round(sum / months.length)).toBe(year);
      else if (key in FLOW_WEIGHTS) expect(sum).toBe(year);
      else expect(months.at(-1)).toBe(year);
      for (const m of chart.months!) expect(EN).toHaveProperty([m.name]);
    }
  });

  it("switches the dialog between years and months", () => {
    render(<HeadlineTrend chart={cardTrends(buildEducationView, "2024-2025").attendance} />);
    fireEvent.click(screen.getByRole("button", { name: /Davomat dinamikasi/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getAllByRole("row")).toHaveLength(6);

    fireEvent.click(within(dialog).getByRole("button", { name: "Oylar" }));
    const rows = within(dialog).getAllByRole("row");
    expect(rows).toHaveLength(10);
    expect(rows[1]).toHaveTextContent("May86−2↓ −2 foiz band");
    expect(rows[9]).toHaveTextContent("Sen92——");
  });

  it("has English labels", () => {
    for (const key of ["Fakultetlar soni dinamikasi", "{name}: yillik dinamika", "O'quv yili", "Soni", "Qiymat", "Farqi", "O'zgarish", "f.b.", "Oy", "Oylar", "Yillar", "Davr kesimi", "{year}: oylar kesimida"]) {
      expect(EN).toHaveProperty([key]);
    }
  });
});
