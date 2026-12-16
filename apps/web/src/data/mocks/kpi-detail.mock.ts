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
};

/** Relative weight of each faculty's doctoral students. */
export const DOCTORAL_WEIGHT: ByFaculty = {
  "mat-comp": 1.5, "phys-tech": 1.2, "chem-bio": 1.4, "geo-agro": 0.8, "hist-phil": 1.1, "uzb-phil": 1.1,
};

/** Relative weight of state-grant students (geography and physics lean on grants a little more). */
export const GRANT_WEIGHT: ByFaculty = {
  "mat-comp": 1.15, "phys-tech": 1.2, "chem-bio": 1.1, "geo-agro": 1.25, "hist-phil": 1.1, "uzb-phil": 1.0,
};

/** Departments (sum 54), bachelor's directions (sum 68) and master's specialities (sum 32). */
export const DEPARTMENTS: ByFaculty = {
  "mat-comp": 11, "phys-tech": 9, "chem-bio": 9, "geo-agro": 8, "hist-phil": 8, "uzb-phil": 9,
};
export const DIRECTIONS: ByFaculty = {
  "mat-comp": 15, "phys-tech": 11, "chem-bio": 11, "geo-agro": 10, "hist-phil": 10, "uzb-phil": 11,
};
export const SPECIALITIES: ByFaculty = {
  "mat-comp": 6, "phys-tech": 4, "chem-bio": 6, "geo-agro": 4, "hist-phil": 6, "uzb-phil": 6,
};

/** Teaching and laboratory floor area per student, m². */
export const AREA_PER_STUDENT: ByFaculty = {
  "mat-comp": 5.8, "phys-tech": 7.4, "chem-bio": 8.1, "geo-agro": 6.2, "hist-phil": 4.9, "uzb-phil": 4.6,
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
  ["40 yoshgacha", 20],
  ["40–49 yosh", 30],
  ["50–59 yosh", 30],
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

/**
 * Dual, joint-programme and foreign students. The totals of 2024-2025 (dual students, joint
 * programme directions, foreign students) repeat the statistics panel; the splits are synthetic.
 */
export const DUAL_STUDENTS = 4858;
export const JOINT_STUDENTS: [level: string, students: number, color: string][] = [
  ["Bakalavriat (6 ta yo'nalish)", 312, "#3E5BA1"],
  ["Magistratura (5 ta yo'nalish)", 86, "#F26A1B"],
];
export const FOREIGN_BY_COUNTRY: [country: string, students: number][] = [
  ["Turkmaniston", 46],
  ["Afg'oniston", 23],
  ["Tojikiston", 18],
  // Countries with only a few students are not named.
  ["Boshqa davlatlar", 13],
];

/** Weights of the bachelor admission by programme of study, alphabetical; the small ones are grouped. */
export const ADMISSION_DIRECTIONS: [programme: string, weight: number][] = [
  ["Axborot tizimlari va texnologiyalari", 8],
  ["Biologiya", 4],
  ["Boshlang'ich ta'lim", 10],
  ["Filologiya (ingliz tili)", 9],
  ["Filologiya (o'zbek tili)", 7],
  ["Geografiya", 3],
  ["Iqtisodiyot", 8],
  ["Kimyo", 4],
  ["Maktabgacha ta'lim", 6],
  ["Matematika", 6],
  ["Psixologiya", 4],
  ["Tarix", 5],
  ["Boshqa yo'nalishlar", 26],
];
