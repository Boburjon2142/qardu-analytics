/**
 * Synthetic sample figures for the additional education indicators. Not university statistics:
 * every indicator here is a candidate the owner still has to keep or drop.
 */
import { named, total } from "@/features/activity/types";
import type { ActivityChart, NamedCount } from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import { EDUCATION_MOCK } from "./education.mock";

const COLORS = ["#3E5BA1", "#539883", "#5C61A2", "#5099AC", "#C59752", "#B95F6C"];

/** Position of each period in the three-value rows below. */
const COLUMN: Record<ReportingPeriod, number> = { "2024-2025": 0, "2023-2024": 1, "2022-2023": 2 };

type Row = [string, [number, number, number]];

/** Splits a total by percent weights; the last part takes the remainder so the parts add up. */
const split = (whole: number, parts: [string, number][]): NamedCount[] => {
  let left = whole;
  return named(
    parts.map(([name, weight], i) => {
      const count = i === parts.length - 1 ? left : Math.round((whole * weight) / 100);
      left -= count;
      return [name, count, COLORS[i]];
    })
  );
};

export function educationExtraSections(period: ReportingPeriod): { title: string; charts: ActivityChart[] }[] {
  const { admission } = EDUCATION_MOCK[period];
  const admitted = total(admission.byLevel);
  const rows = (values: Row[]) =>
    named(values.map(([name, years], i) => [name, years[COLUMN[period]], COLORS[i]]));

  return [
    {
      title: "Qabul tarkibi",
      charts: [
        { type: "hbars", title: "Qabul: hududlar", unit: "nafar", accent: "blue", after: "Qabul: moliyalashtirish turi", showValues: true, list: true, items: split(admitted, [["Qashqadaryo", 71], ["Surxondaryo", 11], ["Samarqand", 7], ["Buxoro", 4], ["Navoiy", 3], ["Boshqa hududlar", 4]]) },
      ],
    },
    {
      title: "O'quv jarayoni",
      charts: [
        { type: "hbars", title: "Chet tili sertifikatiga ega talabalar", unit: "nafar", accent: "indigo", after: "Bitiruvchilar bandligi", color: "#5C61A2", list: true, noShare: true, items: rows([["CEFR B2", [1960, 1610, 1280]], ["IELTS", [820, 640, 470]], ["CEFR C1", [410, 320, 240]], ["Boshqa sertifikatlar", [290, 250, 210]]]) },
        { type: "hbars", title: "Yaratilgan o'quv adabiyotlari", unit: "ta", accent: "indigo", after: "Chet tili sertifikatiga ega talabalar", stacked: true, list: true, items: rows([["Darslik", [46, 39, 31]], ["O'quv qo'llanma", [128, 112, 97]], ["Uslubiy ko'rsatma", [215, 198, 176]]]) },
      ],
    },
  ];
}
