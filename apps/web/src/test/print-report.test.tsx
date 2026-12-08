import React from "react";
import { describe, it, expect } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import { PrintReport } from "@/components/print/PrintReport";
import { usePrinting } from "@/components/print/usePrinting";
import { getDatasetByPeriod } from "@/data/mocks/dashboard.mock";

describe("Printing", () => {
  it("is on only between beforeprint and afterprint", () => {
    const { result } = renderHook(() => usePrinting());
    expect(result.current).toBe(false);

    act(() => {
      window.dispatchEvent(new Event("beforeprint"));
    });
    expect(result.current).toBe(true);

    act(() => {
      window.dispatchEvent(new Event("afterprint"));
    });
    expect(result.current).toBe(false);
  });

  it("report carries the period, every faculty and the sample data warning", () => {
    const data = getDatasetByPeriod("2024-2025");
    render(<PrintReport data={data} periodLabel="2024–2025 o'quv yili" isSampleData />);

    expect(screen.getByText(/2024–2025 o'quv yili/)).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("rasmiy statistikasi emas");
    for (const faculty of data.students.byFaculty) {
      // Once in the students' chart and once in the teachers'.
      expect(screen.getAllByText(faculty.name)).toHaveLength(2);
    }
  });
});
