/**
 * Synthetic sample figures for the university page: five-year headcounts and the student
 * portrait. Not university statistics; the indicator list still needs the university's approval.
 *
 * Breakdowns are given for 2024-2025 and scaled to the total of the selected year.
 */

/** 2020/21 … 2024/25. The last three match the headline totals of each reporting period. */
export const STUDENT_HEADCOUNT = [17200, 18700, 20400, 22800, 24500];
export const STAFF_HEADCOUNT = [980, 1030, 1090, 1180, 1250];
export const FACULTY_COUNT = [10, 11, 11, 12, 12];

type Row = [name: string, count: number, color?: string];

export const GENDER_ROWS: Row[] = [
  ["Ayollar", 13720, "#B56989"],
  ["Erkaklar", 10780, "#3E5BA1"],
];

export const FUNDING_ROWS: Row[] = [
  ["Davlat granti", 6860, "#539883"],
  ["To'lov-kontrakt", 17640, "#3E5BA1"],
];

export const LANGUAGE_ROWS: Row[] = [
  ["O'zbek tili", 22300, "#3E5BA1"],
  ["Rus tili", 1470, "#5099AC"],
  ["Ingliz tili", 730, "#C59752"],
];

/** The first row is the home region; DISTRICT_ROWS breaks it down. */
export const REGION_ROWS: Row[] = [
  ["Qashqadaryo viloyati", 18620],
  ["Surxondaryo viloyati", 2450],
  ["Samarqand viloyati", 1470],
  ["Buxoro viloyati", 735],
  ["Navoiy viloyati", 490],
  ["Boshqa hududlar", 612],
  ["Xorijiy davlatlar", 123],
];

export const DISTRICT_ROWS: Row[] = [
  ["Qarshi shahri", 3180],
  ["Shahrisabz shahri", 820],
  ["Qarshi tumani", 1720],
  ["Koson", 1650],
  ["Chiroqchi", 1540],
  ["Kitob", 1330],
  ["Qamashi", 1260],
  ["Shahrisabz tumani", 1150],
  ["Yakkabog'", 1120],
  ["Kasbi", 1040],
  ["G'uzor", 990],
  ["Nishon", 770],
  ["Muborak", 590],
  ["Mirishkor", 540],
  ["Dehqonobod", 520],
  ["Ko'kdala", 400],
];
