/**
 * Synthetic parameters for the headline-figure pages (students, faculties, staff). They only
 * decide how the existing totals are split; the totals themselves come from the other mocks.
 * Not university statistics; the indicator list still needs the university's approval.
 *
 * Per-faculty tables are keyed by the ids of `FACULTIES_LIST`.
 */

type ByFaculty = Record<string, number>;

/** Relative weight of each faculty's master's students. */
export const MASTER_WEIGHT: ByFaculty = {
  "mat-comp": 1.2, "phys-tech": 0.9, "chem-bio": 1.0, "geo-agro": 0.7, "hist-phil": 0.9, "uzb-phil": 1.1,
  "for-lang": 1.2, pedagogy: 1.3, arts: 0.6, "phys-cult": 0.5, "econ-tour": 1.4, law: 1.3,
};

/** Relative weight of each faculty's doctoral students. */
export const DOCTORAL_WEIGHT: ByFaculty = {
  "mat-comp": 1.5, "phys-tech": 1.2, "chem-bio": 1.4, "geo-agro": 0.8, "hist-phil": 1.1, "uzb-phil": 1.1,
  "for-lang": 0.9, pedagogy: 0.8, arts: 0.5, "phys-cult": 0.3, "econ-tour": 0.9, law: 0.7,
};

/** Relative weight of state-grant students (arts and education lean on grants, economics and law less). */
export const GRANT_WEIGHT: ByFaculty = {
  "mat-comp": 1.15, "phys-tech": 1.2, "chem-bio": 1.1, "geo-agro": 1.25, "hist-phil": 1.1, "uzb-phil": 1.0,
  "for-lang": 0.8, pedagogy: 1.3, arts: 1.35, "phys-cult": 1.05, "econ-tour": 0.55, law: 0.6,
};

/** Departments (sum 54), bachelor's directions (sum 68) and master's specialities (sum 32). */
export const DEPARTMENTS: ByFaculty = {
  "mat-comp": 6, "phys-tech": 5, "chem-bio": 5, "geo-agro": 4, "hist-phil": 4, "uzb-phil": 5,
  "for-lang": 6, pedagogy: 5, arts: 3, "phys-cult": 3, "econ-tour": 5, law: 3,
};
export const DIRECTIONS: ByFaculty = {
  "mat-comp": 8, "phys-tech": 6, "chem-bio": 6, "geo-agro": 5, "hist-phil": 5, "uzb-phil": 6,
  "for-lang": 7, pedagogy: 7, arts: 4, "phys-cult": 4, "econ-tour": 6, law: 4,
};
export const SPECIALITIES: ByFaculty = {
  "mat-comp": 3, "phys-tech": 2, "chem-bio": 3, "geo-agro": 2, "hist-phil": 3, "uzb-phil": 3,
  "for-lang": 3, pedagogy: 4, arts: 2, "phys-cult": 2, "econ-tour": 3, law: 2,
};

/** Teaching and laboratory floor area per student, m². */
export const AREA_PER_STUDENT: ByFaculty = {
  "mat-comp": 5.8, "phys-tech": 7.4, "chem-bio": 8.1, "geo-agro": 6.2, "hist-phil": 4.9, "uzb-phil": 4.6,
  "for-lang": 5.1, pedagogy: 4.8, arts: 9.2, "phys-cult": 11.5, "econ-tour": 4.4, law: 4.1,
};

/** Attrition (expelled, transferred out, on leave) weighs most on the first courses. */
export const COURSE_ATTRITION_WEIGHT = [2.2, 1.4, 0.9, 0.5, 0.3];

/** Share of attrition within the headcount of the start of the year. */
export const STUDENT_ATTRITION_RATE = 0.016;
export const STAFF_LEAVER_RATE = 0.066;

export const STUDENT_AGE: [name: string, weight: number][] = [
  ["18–19 yosh", 38],
  ["20–21 yosh", 34],
  ["22–23 yosh", 18],
  ["24 va katta", 10],
];

/** Share of all students; the groups overlap, so they are not parts of one whole. */
export const SOCIAL_GROUPS: [name: string, share: number][] = [
  ["Nogironligi bo'lgan talabalar", 0.008],
  ["Yetim va ota-onasi qaramog'idan mahrum", 0.016],
  ["Kam ta'minlangan oilalardan", 0.065],
  ["Ko'p bolali oilalardan", 0.042],
];

/** Programmes by the year their accreditation ends (sum of weights = 68 programmes). */
export const ACCREDITATION_END: [name: string, weight: number][] = [
  ["2027", 10],
  ["2028", 16],
  ["2029", 22],
  ["2030 va keyin", 20],
];

export const EMPLOYMENT_TYPE: [name: string, weight: number][] = [
  ["Asosiy shtat", 78],
  ["Ichki o'rindosh", 8],
  ["Tashqi o'rindosh", 5],
  ["Soatbay", 9],
];

export const STAFF_AGE: [name: string, weight: number][] = [
  ["29 yoshgacha", 14],
  ["30–39 yosh", 27],
  ["40–49 yosh", 30],
  ["50–59 yosh", 20],
  ["60 va katta", 9],
];

export const STAFF_TENURE: [name: string, weight: number][] = [
  ["5 yilgacha", 20],
  ["6–10 yil", 28],
  ["11–20 yil", 31],
  ["21 yildan ortiq", 21],
];

/** Study years of master's students. */
export const MASTER_YEAR: [name: string, weight: number][] = [
  ["1-kurs", 53],
  ["2-kurs", 47],
];

/** Age and length of service of doctors of science; broad groups, so none of them gets small. */
export const DSC_AGE: [name: string, weight: number][] = [
  ["40 yoshgacha", 18],
  ["40–49 yosh", 30],
  ["50–59 yosh", 32],
  ["60 va katta", 20],
];
export const DSC_TENURE: [name: string, weight: number][] = [
  ["10 yilgacha", 22],
  ["11–20 yil", 40],
  ["21 yildan ortiq", 38],
];

/** Further training in the last three years, by the main form. */
export const TRAINING: [name: string, weight: number][] = [
  ["Mamlakat ichida", 52],
  ["Xorijda", 9],
  ["Onlayn", 21],
  ["Oxirgi 3 yilda oshirmagan", 18],
];

export const LEAVE_REASONS: [name: string, weight: number][] = [
  ["Pensiyaga chiqqanlar", 40],
  ["Boshqa oliy ta'lim muassasasiga o'tganlar", 35],
  ["Boshqa sabablar bilan ketganlar", 25],
];

/** Share of staff with a doctoral degree in the first two of the five years; the rest comes from the period datasets. */
export const SCIENTIFIC_SHARE_EARLY_YEARS = [41.2, 42.6];
