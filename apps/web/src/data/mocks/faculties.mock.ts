export interface FacultyMeta {
  id: string;
  name: string;
  shortName: string;
  establishedYear: number;
}

export const FACULTIES_LIST: FacultyMeta[] = [
  { id: "mat-comp", name: "Matematika va kompyuter ilmlari fakulteti", shortName: "Matematika va KI", establishedYear: 1992 },
  { id: "phys-tech", name: "Fizika va texnologik ta'lim fakulteti", shortName: "Fizika va TT", establishedYear: 1992 },
  { id: "chem-bio", name: "Kimyo va biologiya fakulteti", shortName: "Kimyo-biologiya", establishedYear: 1993 },
  { id: "geo-agro", name: "Geografiya va agronomiya fakulteti", shortName: "Geografiya", establishedYear: 1995 },
  { id: "hist-phil", name: "Tarix va falsafa fakulteti", shortName: "Tarix", establishedYear: 1992 },
  { id: "uzb-phil", name: "O'zbek filologiyasi fakulteti", shortName: "O'zbek filologiyasi", establishedYear: 1992 },
];
