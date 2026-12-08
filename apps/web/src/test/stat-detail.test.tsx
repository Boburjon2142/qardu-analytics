import React, { useState } from "react";
import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Users } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatDetailDialog } from "@/components/dashboard/StatDetailDialog";
import { buildCultureView } from "@/features/culture/view";
import { buildEducationView } from "@/features/education/summary";
import { buildFinanceView } from "@/features/finance/view";
import { buildResearchView } from "@/features/research/view";
import { LanguageProvider } from "@/i18n/LanguageProvider";

const identity = (text: string) => text;

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <LanguageProvider>
      <StatCard
        title="Xodimlar"
        value={1250}
        unit="nafar"
        icon={Users}
        accentColor="indigo"
        onOpen={() => setOpen(true)}
      />
      {open && (
        <StatDetailDialog
          detail={{
            title: "Xodimlar",
            value: 1250,
            unit: "nafar",
            subMetrics: [{ label: "Fan doktori", value: "85 nafar" }],
            charts: [
              {
                type: "donut",
                title: "Ilmiy darajalar",
                unit: "nafar",
                accent: "indigo",
                items: [
                  { id: "a", name: "Fan doktori", count: 85 },
                  { id: "b", name: "Falsafa doktori", count: 465 },
                ],
              },
            ],
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </LanguageProvider>
  );
}

describe("Card details dialog", () => {
  it("opens from the card by click and keyboard, and closes with Escape, the button and the backdrop", () => {
    render(<Harness />);
    const card = screen.getByRole("button", { name: /Xodimlar/ });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(card);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByRole("heading", { name: "Xodimlar" })).toBeInTheDocument();
    // Shown both as a sub-metric and in the chart legend.
    expect(within(dialog).getAllByText("Fan doktori").length).toBeGreaterThanOrEqual(2);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.keyDown(card, { key: "Enter" });
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Yopish" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.keyDown(card, { key: " " });
    fireEvent.mouseDown(screen.getByRole("dialog").parentElement as HTMLElement);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("a card without onOpen is not a button", () => {
    render(
      <LanguageProvider>
        <StatCard title="Xodimlar" value={1} icon={Users} accentColor="indigo" />
      </LanguageProvider>
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Card details content", () => {
  it.each([
    ["education", buildEducationView],
    ["research", buildResearchView],
    ["culture", buildCultureView],
    ["finance", buildFinanceView],
  ])("%s: every card has a section with charts at the same position", (_name, build) => {
    const view = build("2024-2025", identity);
    // Further sections may follow, but none of the cards may be left without one.
    expect(view.sections.length).toBeGreaterThanOrEqual(view.cards.length);
    view.sections.forEach((section) => expect(section.charts.length).toBeGreaterThan(0));
  });
});
