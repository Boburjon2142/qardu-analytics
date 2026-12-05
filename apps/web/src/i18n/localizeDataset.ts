import type { DashboardDataset } from "@/features/dashboard/types";
import type { TFunction } from "./LanguageProvider";

/** Translates the human-readable labels inside the dataset; ids and numbers are untouched. */
export function localizeDataset(data: DashboardDataset, t: TFunction): DashboardDataset {
  const names = <T extends { name: string }>(items: T[]): T[] =>
    items.map((item) => ({ ...item, name: t(item.name) }));
  const { students, infrastructure, teachersAndResearch } = data;

  return {
    ...data,
    students: {
      ...students,
      byFaculty: names(students.byFaculty),
      byLevel: names(students.byLevel),
      byType: names(students.byType),
      byCourse: names(students.byCourse),
    },
    infrastructure: {
      buildings: names(infrastructure.buildings).map((b) => ({ ...b, type: t(b.type) })),
      dormitories: names(infrastructure.dormitories),
    },
    teachersAndResearch: {
      byTitle: names(teachersAndResearch.byTitle),
      byDegree: names(teachersAndResearch.byDegree),
      publications: teachersAndResearch.publications.map((p) => ({
        ...p,
        category: t(p.category),
      })),
      byFaculty: teachersAndResearch.byFaculty.map((f) => ({
        ...f,
        facultyName: t(f.facultyName),
      })),
    },
  };
}
