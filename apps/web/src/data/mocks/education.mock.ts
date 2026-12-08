/**
 * Synthetic sample figures for the academic activity page. Not university statistics; the
 * indicator list itself is a proposal that still needs the university's approval.
 */
import { named, yearTrend } from "@/features/activity/types";
import type { ReportingPeriod } from "@/features/dashboard/types";
import type { EducationDataset } from "@/features/education/types";

const levels = (bachelor: number, master: number, phd: number) =>
  named([
    ["Bakalavriat", bachelor, "#3E5BA1"],
    ["Magistratura", master, "#5C61A2"],
    ["Doktorantura", phd, "#5099AC"],
  ]);

const grades = (excellent: number, good: number, fair: number, failed: number) =>
  named([
    ["A'lo", excellent, "#539883"],
    ["Yaxshi", good, "#3E5BA1"],
    ["Qoniqarli", fair, "#C59752"],
    ["Qoniqarsiz", failed, "#B95F6C"],
  ]);

const courses = (values: number[]) =>
  named(values.map((value, i) => [`${i + 1}-kurs`, value]));

const months = (values: number[]) =>
  named(
    ["Sen", "Okt", "Noy", "Dek", "Yan", "Fev", "Mar", "Apr", "May"].map((month, i) => [month, values[i]])
  );

const employment = (employed: number, studying: number, other: number) =>
  named([
    ["Ishga joylashgan", employed, "#539883"],
    ["O'qishni davom ettirgan", studying, "#3E5BA1"],
    ["Hali band emas", other, "#C59752"],
  ]);

/** Graduates grouped by broad field of study; the individual specialities are too many for a ring. */
const fields = (values: number[]) =>
  named(
    (
      [
        ["Pedagogika", "#3E5BA1"],
        ["Filologiya va tillar", "#539883"],
        ["Aniq va tabiiy fanlar", "#5C61A2"],
        ["Iqtisodiyot va boshqaruv", "#C59752"],
        ["Axborot texnologiyalari", "#5099AC"],
        ["Boshqa yo'nalishlar", "#B95F6C"],
      ] as const
    ).map(([name, color], i) => [name, values[i], color])
  );

const ATTENDED = [85, 86, 87, 88, 89];
const ADMITTED = [4900, 5400, 5930, 6650, 7150];
const GRADUATED = [3900, 4250, 4700, 5150, 5600];

export const EDUCATION_MOCK: Record<ReportingPeriod, EducationDataset> = {
  "2024-2025": {
    admission: {
      byLevel: levels(6390, 680, 80),
      byFunding: named([
        ["Davlat granti", 2000, "#539883"],
        ["To'lov-kontrakt", 5150, "#3E5BA1"],
      ]),
      byType: named([["Kunduzgi", 4440], ["Sirtqi", 1980], ["Kechki", 480], ["Masofaviy", 250]]),
      trend: yearTrend(ADMITTED, 5),
    },
    performance: { grades: grades(5340, 9800, 7660, 1450), goodShareByCourse: courses([58, 60, 63, 67, 70]) },
    attendance: {
      byMonth: months([92, 91, 90, 88, 87, 90, 89, 88, 86]),
      byCourse: courses([91, 90, 89, 88, 86]),
      unexcusedRate: 4,

      byYear: yearTrend(ATTENDED, 5),
    },
    graduation: {
      byLevel: levels(4750, 780, 70),
      employment: employment(4030, 620, 950),
      honors: 560,
      byField: fields([1790, 1120, 950, 780, 560, 400]),
      trend: yearTrend(GRADUATED, 5),
    },
  },
  "2023-2024": {
    admission: {
      byLevel: levels(5950, 630, 70),
      byFunding: named([
        ["Davlat granti", 1830, "#539883"],
        ["To'lov-kontrakt", 4820, "#3E5BA1"],
      ]),
      byType: named([["Kunduzgi", 4130], ["Sirtqi", 1840], ["Kechki", 450], ["Masofaviy", 230]]),
      trend: yearTrend(ADMITTED, 4),
    },
    performance: { grades: grades(4800, 9000, 7280, 1470), goodShareByCourse: courses([57, 59, 62, 66, 69]) },
    attendance: {
      byMonth: months([91, 90, 89, 87, 86, 89, 88, 87, 85]),
      byCourse: courses([90, 89, 88, 87, 85]),
      unexcusedRate: 5,

      byYear: yearTrend(ATTENDED, 4),
    },
    graduation: {
      byLevel: levels(4390, 700, 60),
      employment: employment(3600, 560, 990),
      honors: 490,
      byField: fields([1650, 1030, 880, 720, 500, 370]),
      trend: yearTrend(GRADUATED, 4),
    },
  },
  "2022-2023": {
    admission: {
      byLevel: levels(5310, 560, 60),
      byFunding: named([
        ["Davlat granti", 1600, "#539883"],
        ["To'lov-kontrakt", 4330, "#3E5BA1"],
      ]),
      byType: named([["Kunduzgi", 3680], ["Sirtqi", 1640], ["Kechki", 400], ["Masofaviy", 210]]),
      trend: yearTrend(ADMITTED, 3),
    },
    performance: { grades: grades(4150, 7900, 6610, 1470), goodShareByCourse: courses([56, 58, 61, 64, 68]) },
    attendance: {
      byMonth: months([90, 89, 88, 86, 85, 88, 87, 86, 84]),
      byCourse: courses([89, 88, 87, 86, 84]),
      unexcusedRate: 5,

      byYear: yearTrend(ATTENDED, 3),
    },
    graduation: {
      byLevel: levels(4030, 620, 50),
      employment: employment(3150, 500, 1050),
      honors: 430,
      byField: fields([1520, 940, 810, 650, 440, 340]),
      trend: yearTrend(GRADUATED, 3),
    },
  },
};
