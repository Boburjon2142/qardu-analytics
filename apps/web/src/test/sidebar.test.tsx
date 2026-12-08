import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppSidebar } from "@/components/layout/AppSidebar";

describe("AppSidebar Component", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the 5 activity sections in order", () => {
    localStorage.setItem("qardu_sidebar_collapsed", "false");
    render(<AppSidebar mobileOpen={false} onMobileClose={() => {}} />);

    const labels = [
      "Universitet",
      "O'quv faoliyati",
      "Ilmiy faoliyat",
      "Ma'naviy-ma'rifiy va sport",
      "Moliyaviy faoliyat",
    ];
    const nodes = labels.map((label) => screen.getByText(label));
    nodes.slice(1).forEach((node, i) => {
      expect(nodes[i].compareDocumentPosition(node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });

  it("links to the alumni portal in a new tab, also when collapsed", () => {
    render(<AppSidebar mobileOpen={false} onMobileClose={() => {}} />);

    const link = screen.getByRole("link", { name: /Bitiruvchilar portali/ });
    expect(link).toHaveAttribute("href", "https://alumni.qarshidu.uz/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
  });

  it("says sign-in is not available yet, without asking for credentials", () => {
    render(<AppSidebar mobileOpen={false} onMobileClose={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "Kirish" }));
    const dialog = screen.getByRole("dialog", { name: "Kirish" });
    expect(dialog).toHaveTextContent("Shaxsiy kabinet hali ishga tushirilmagan.");
    expect(dialog.querySelector("input")).toBeNull();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is collapsed by default and persists expanded toggle in localStorage", () => {
    render(<AppSidebar mobileOpen={false} onMobileClose={() => {}} />);

    const toggleBtn = screen.getByLabelText("Yon panelni kengaytirish");
    expect(toggleBtn).toBeInTheDocument();

    // Click toggle to expand
    fireEvent.click(toggleBtn);
    expect(localStorage.getItem("qardu_sidebar_collapsed")).toBe("false");

    // Click again to collapse
    const collapseBtn = screen.getByLabelText("Yon panelni ixchamlashtirish");
    fireEvent.click(collapseBtn);
    expect(localStorage.getItem("qardu_sidebar_collapsed")).toBe("true");
  });

  it("calls onMobileClose when Escape key is pressed", () => {
    const handleClose = vi.fn();
    render(<AppSidebar mobileOpen={true} onMobileClose={handleClose} />);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(handleClose).toHaveBeenCalled();
  });
});
