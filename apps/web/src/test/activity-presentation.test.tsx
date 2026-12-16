import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { buildActivitySlides } from "@/components/activity/activitySlides";
import { PresentationMode } from "@/components/presentation/PresentationMode";
import { buildFinanceView } from "@/features/finance/view";
import { translate } from "@/i18n/LanguageProvider";

beforeAll(() => {
  // jsdom has no ResizeObserver; the slides only need it to exist.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});

describe("Activity page presentation", () => {
  it("shows the headline cards and then the charts of each section", () => {
    const view = buildFinanceView("2024-2025", (text, vars) => translate("uz", text, vars));
    const slides = buildActivitySlides(view);
    // The headline cards, then two charts per slide.
    expect(slides).toHaveLength(1 + view.sections.reduce((sum, section) => sum + Math.ceil(section.charts.length / 2), 0));

    render(
      <PresentationMode
        data={view}
        slides={slides}
        isSampleData
        periodLabel="2024–2025 o'quv yili"
        onClose={() => {}}
      />
    );
    expect(screen.getByText("268")).toBeInTheDocument();
    expect(screen.getByRole("note")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(view.sections[0].title);
    expect(screen.getByText(view.sections[0].charts[0].title)).toBeInTheDocument();
  });
});
