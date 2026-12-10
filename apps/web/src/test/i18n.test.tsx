import React from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { SampleDataNotice } from "@/components/layout/SampleDataNotice";
import { SLIDES } from "@/components/presentation/slides";
import { REPORTING_PERIOD_OPTIONS, getDatasetByPeriod } from "@/data/mocks/dashboard.mock";
import { KPI_CARDS, buildDormSupplySegments } from "@/features/dashboard/kpiCards";
import { EN } from "@/i18n/en";
import { LanguageProvider, translate } from "@/i18n/LanguageProvider";
import { LanguageSwitch } from "@/i18n/LanguageSwitch";

describe("Language switch", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("every dataset label, KPI text, period and slide title has an English entry", () => {
    const data = getDatasetByPeriod("2024-2025");
    const { students, infrastructure, teachersAndResearch } = data;
    const labels = [
      ...[
        ...students.byFaculty,
        ...students.byLevel,
        ...students.byType,
        ...students.byCourse,
        ...infrastructure.buildings,
        ...infrastructure.dormitories,
        ...teachersAndResearch.byTitle,
        ...teachersAndResearch.byDegree,
        ...buildDormSupplySegments(students.dormitorySupply),
      ].map((item) => item.name),
      ...infrastructure.buildings.map((b) => b.type),
      ...teachersAndResearch.publications.map((p) => p.category),
      ...teachersAndResearch.byFaculty.map((f) => f.facultyName),
      ...KPI_CARDS.flatMap((c) => [
        c.title,
        c.unit,
        ...(c.trendText ? [c.trendText] : []),
        ...c.subMetrics.flatMap((m) => [m.label, m.value]).filter((v) => /[a-z]/i.test(v)),
      ]),
      ...REPORTING_PERIOD_OPTIONS.map((o) => o.label),
      "+{n}% o'sish",
      "−{n}% kamayish",
      ...SLIDES.map((s) => s.title),
    ];

    expect(labels.filter((label) => !(label in EN))).toEqual([]);
  });

  it("fills placeholders and falls back to Uzbek", () => {
    expect(translate("en", "{number}-slayd: {title}", { number: 2, title: "A" })).toBe("Slide 2: A");
    expect(translate("en", "Tarjimasi yo'q matn")).toBe("Tarjimasi yo'q matn");
    expect(translate("uz", "Chop etish")).toBe("Chop etish");
  });

  it("switches the interface to English, remembers it and switches back", () => {
    render(
      <LanguageProvider>
        <LanguageSwitch />
        <SampleDataNotice />
        <AppSidebar mobileOpen={false} onMobileClose={() => {}} />
      </LanguageProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("note")).toHaveTextContent("The site is under development in test mode");
    expect(screen.getByRole("link", { name: /Alumni portal/ })).toBeInTheDocument();
    expect(localStorage.getItem("qardu_lang")).toBe("en");
    expect(document.documentElement.lang).toBe("en");

    fireEvent.click(screen.getByRole("button", { name: "O'zbekcha" }));
    expect(screen.getByRole("note")).toHaveTextContent("sinov rejimida");
    expect(document.documentElement.lang).toBe("uz");
  });
});
