import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { VerticalBarChart } from "@/components/charts/VerticalBarChart";
import { isYearSeries, yearTrend } from "@/features/activity/types";

const courses = [
  { name: "1-kurs", count: 100 },
  { name: "2-kurs", count: 80 },
];

describe("Vertical bar chart year-over-year change", () => {
  it("treats only academic years as a time series", () => {
    expect(isYearSeries(yearTrend([1, 2, 3], 3))).toBe(true);
    expect(isYearSeries(courses)).toBe(false);
    expect(isYearSeries(yearTrend([1], 1))).toBe(false);
  });

  it("writes the change of the latest year, up or down", () => {
    const { rerender } = render(<VerticalBarChart data={yearTrend([200, 250], 2)} />);
    expect(screen.getByText("↑ +25%")).toBeInTheDocument();
    expect(screen.getByText("o'tgan yilga nisbatan")).toBeInTheDocument();

    rerender(<VerticalBarChart data={yearTrend([200, 150], 2)} />);
    expect(screen.getByText("↓ −25%")).toBeInTheDocument();
  });

  it("compares percentages by their difference", () => {
    render(<VerticalBarChart data={yearTrend([40, 42.5], 2)} unit="%" />);
    expect(screen.getByText("↑ +2.5%")).toBeInTheDocument();
  });

  it("shows no change for categories or after a zero year", () => {
    const { rerender } = render(<VerticalBarChart data={courses} />);
    expect(screen.queryByText("o'tgan yilga nisbatan")).not.toBeInTheDocument();

    rerender(<VerticalBarChart data={yearTrend([0, 5], 2)} />);
    expect(screen.queryByText("o'tgan yilga nisbatan")).not.toBeInTheDocument();
  });
});
