import {
  AcademicTitleData,
  AcademicDegreeData,
  FacultyTeacherData,
} from "@/features/dashboard/types";

// Sum = 1 250
export const TEACHERS_BY_TITLE_MOCK: AcademicTitleData[] = [
  { id: "prof", name: "Professor", count: 75, percentage: 6.0, color: "#5C61A2" },
  { id: "assoc_prof", name: "Dotsent", count: 345, percentage: 27.6, color: "#3E5BA1" },
  { id: "senior_res", name: "Katta ilmiy xodim", count: 95, percentage: 7.6, color: "#5099AC" },
  { id: "no_title", name: "Ilmiy unvonsiz (Katta o'qituvchi / Assistent)", count: 735, percentage: 58.8, color: "#94A3B8" },
];

// Sum = 1 250
export const TEACHERS_BY_DEGREE_MOCK: AcademicDegreeData[] = [
  { id: "dsc", name: "Fan doktori", count: 85, percentage: 6.8, color: "#539883" },
  { id: "phd", name: "Falsafa doktori (fan nomzodi)", count: 465, percentage: 37.2, color: "#3E5BA1" },
  { id: "no_degree", name: "Ilmiy darajasiz", count: 700, percentage: 56.0, color: "#94A3B8" },
];

// Sum = 1 250 across all 6 faculties
export const TEACHERS_BY_FACULTY_MOCK: FacultyTeacherData[] = [
  { id: "mat-comp", facultyName: "Matematika va kompyuter ilmlari fakulteti", shortName: "Matematika va KI", teacherCount: 255, dscCount: 19, phdCount: 99 },
  { id: "chem-bio", facultyName: "Kimyo va biologiya fakulteti", shortName: "Kimyo-biologiya", teacherCount: 227, dscCount: 17, phdCount: 86 },
  { id: "uzb-phil", facultyName: "O'zbek filologiyasi fakulteti", shortName: "O'zbek filologiyasi", teacherCount: 218, dscCount: 15, phdCount: 85 },
  { id: "hist-phil", facultyName: "Tarix va falsafa fakulteti", shortName: "Tarix", teacherCount: 199, dscCount: 14, phdCount: 72 },
  { id: "phys-tech", facultyName: "Fizika va texnologik ta'lim fakulteti", shortName: "Fizika va TT", teacherCount: 185, dscCount: 12, phdCount: 67 },
  { id: "geo-agro", facultyName: "Geografiya va agronomiya fakulteti", shortName: "Geografiya", teacherCount: 166, dscCount: 8, phdCount: 56 },
];
