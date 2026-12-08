import type { DashboardDataset } from "@/features/dashboard/types";
import { Building2, GraduationCap, Users, type LucideIcon } from "lucide-react";
import type { DormitorySupplyData, KpiSummary } from "./types";

/** Single source of truth for the headline KPI cards (dashboard and presentation mode). */
export interface KpiCardConfig {
  id: "students" | "faculties" | "teachers";
  /** Path segment of the detail page, /korsatkichlar/<slug>. */
  slug: string;
  title: string;
  unit: string;
  valueKey: keyof Pick<KpiSummary, "totalStudents" | "totalFaculties" | "totalTeachers">;
  icon: LucideIcon;
  accent: "blue" | "green" | "indigo";
  /** Fixed remark under the figure. Left out for students, whose growth is computed per year. */
  trendText?: string;
  subMetrics: { label: string; value: string }[];
}

export const KPI_CARDS: KpiCardConfig[] = [
  {
    id: "students",
    slug: "talabalar",
    title: "Talabalar",
    unit: "nafar",
    valueKey: "totalStudents",
    icon: GraduationCap,
    accent: "blue",
    subMetrics: [
      { label: "Bakalavr", value: "22 200" },
      { label: "Magistr", value: "2 050" },
      { label: "Doktorant", value: "250" },
    ],
  },
  {
    id: "faculties",
    slug: "fakultetlar",
    title: "Fakultetlar",
    unit: "ta",
    valueKey: "totalFaculties",
    icon: Building2,
    accent: "green",
    trendText: "100% akkreditatsiya",
    subMetrics: [
      { label: "Kafedralar", value: "54 ta" },
      { label: "Yo'nalishlar", value: "68 ta" },
      { label: "Mutaxassislik", value: "32 ta" },
    ],
  },
  {
    id: "teachers",
    slug: "xodimlar",
    title: "Xodimlar",
    unit: "nafar",
    valueKey: "totalTeachers",
    icon: Users,
    accent: "indigo",
    trendText: "Ilmiy salohiyat: 44%",
    subMetrics: [
      { label: "Fan doktori", value: "85 nafar" },
      { label: "Falsafa doktori", value: "465 nafar" },
      { label: "Prof. / dots.", value: "420 nafar" },
    ],
  },
];

/** Ring segments for dormitory supply (provided vs not provided). */
export function buildDormSupplySegments(supply?: DormitorySupplyData) {
  if (!supply) return [];
  return [
    {
      id: "provided",
      name: "Ta'minlangan",
      count: supply.providedCount,
      percentage: supply.providedRate,
      color: "#539883",
    },
    {
      id: "unprovided",
      name: "Ta'minlanmagan",
      count: supply.unprovidedCount,
      percentage: Number((100 - supply.providedRate).toFixed(1)),
      color: "#B95E6D",
    },
  ];
}

/**
 * Teachers of every faculty, in the order, names and colours of the students' breakdown, so a
 * faculty looks the same in both charts.
 */
export function buildTeachersByFaculty(
  students: DashboardDataset["students"]["byFaculty"],
  teachers: DashboardDataset["teachersAndResearch"]["byFaculty"]
) {
  const count = (id: string) => teachers.find((item) => item.id === id)?.teacherCount ?? 0;
  const whole = students.reduce((sum, faculty) => sum + count(faculty.id), 0);
  return students.map((faculty) => ({
    ...faculty,
    count: count(faculty.id),
    percentage: whole ? Number(((count(faculty.id) / whole) * 100).toFixed(1)) : 0,
  }));
}
