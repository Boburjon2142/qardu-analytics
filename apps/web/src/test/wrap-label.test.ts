import { describe, it, expect } from "vitest";
import { wrapLabel } from "@/components/charts/WrappedTick";
import { TEACHERS_BY_FACULTY_MOCK } from "@/data/mocks/teachers.mock";
import { EN } from "@/i18n/en";

describe("Category names beside horizontal bars", () => {
  it("keeps a short name on one line and breaks a long one between words", () => {
    expect(wrapLabel("Koson", 25, 3)).toEqual(["Koson"]);
    expect(wrapLabel("Fizika va texnologik ta'lim fakulteti", 25, 3)).toEqual([
      "Fizika va texnologik",
      "ta'lim fakulteti",
    ]);
  });

  it("fits every faculty name on two lines of the default width, in both languages", () => {
    for (const { facultyName } of TEACHERS_BY_FACULTY_MOCK) {
      for (const name of [facultyName, EN[facultyName] ?? facultyName]) {
        const lines = wrapLabel(name, 25, 3);
        expect(lines.length, name).toBeLessThanOrEqual(2);
        expect(lines.every((line) => line.length <= 25), name).toBe(true);
      }
    }
  });
});
