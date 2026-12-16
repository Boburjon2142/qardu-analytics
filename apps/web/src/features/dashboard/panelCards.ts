import type { PanelHomeResponse } from "./adapters/panelAdapter";

/** One headline card of the public home page, mirroring the statistics panel's home page. */
export interface PanelCardSpec {
  id: string;
  /** Page the whole card opens: one of the portal, or another site of the university. */
  href?: string;
  title: string;
  subtitle: string;
  /** Panel key (or computed value) shown big, and its unit. */
  value: (v: Record<string, number>) => number | string | null;
  unit: string;
  /** Parts of the headline figure, drawn as one proportional bar. Empty when there is no breakdown. */
  parts?: { label: string; key: string; color: string }[];
  /** Smaller figures below; a missing one is left out, never shown as 0. */
  facts: { label: string; key: string; suffix?: string }[];
}

const has = (v: Record<string, number>, key: string) => typeof v[key] === "number";

export const PANEL_CARDS: PanelCardSpec[] = [
  {
    id: "students",
    href: "/korsatkichlar/talabalar",
    title: "Talabalar",
    subtitle: "Ta'lim dasturlari, dual ta'lim",
    value: (v) => (has(v, "students.total") ? v["students.total"] : null),
    unit: "nafar",
    parts: [
      { label: "Bakalavr dasturlari", key: "programs.total", color: "#3E5BA1" },
      { label: "Magistratura dasturlari", key: "programs.master", color: "#F26A1B" },
      { label: "Doktorantura dasturlari", key: "programs.doc", color: "#539883" },
    ],
    facts: [
      { label: "Dual ta'lim", key: "dual.total" },
      { label: "Xorijiy", key: "foreign.total", suffix: "+" },
      { label: "Stipendiya", key: "sch.total" },
    ],
  },
  {
    id: "teachers",
    href: "/korsatkichlar/xodimlar",
    title: "Professor-o'qituvchilar",
    subtitle: "Ilmiy daraja va salohiyat",
    value: (v) => (has(v, "staff.total") ? v["staff.total"] : null),
    unit: "nafar",
    parts: [
      { label: "Fan doktori (DSc)", key: "staff.dsc", color: "#3E5BA1" },
      { label: "Fan nomzodi (PhD)", key: "staff.phd", color: "#F26A1B" },
    ],
    facts: [
      { label: "Ilmiy salohiyat", key: "sci.potential", suffix: "%" },
      { label: "Ilmiy kengashlar", key: "sci.councils" },
      { label: "Stajirovka", key: "intern.total" },
    ],
  },
  {
    id: "research",
    href: "/ilmiy-faoliyat",
    title: "Ilmiy faoliyat",
    subtitle: "Nashrlar, himoyalar va loyihalar",
    value: (v) => (has(v, "pub.total") ? v["pub.total"] : null),
    unit: "nashr",
    parts: [
      { label: "OAK", key: "pub.oak", color: "#3E5BA1" },
      { label: "Xorijiy", key: "pub.foreign", color: "#F26A1B" },
      { label: "Scopus", key: "pub.scopus", color: "#539883" },
      { label: "WoS", key: "pub.wos", color: "#8B5CF6" },
      { label: "Monografiya", key: "pub.mono", color: "#94A3B8" },
    ],
    facts: [
      { label: "Himoyalar", key: "def.total" },
      { label: "Patentlar", key: "pat.total", suffix: "+" },
      { label: "Scopus va WoS", key: "pub.sw" },
    ],
  },
  {
    id: "graduates",
    href: "https://alumni.qarshidu.uz/",
    title: "Bitiruvchilar",
    subtitle: "Bitiruvchilarning bandligi",
    value: (v) =>
      has(v, "emp.employed") && has(v, "grad.total") && v["grad.total"] > 0
        ? `${((v["emp.employed"] / v["grad.total"]) * 100).toFixed(1).replace(".", ",")}%`
        : null,
    unit: "band",
    parts: [
      { label: "Bandlar", key: "emp.employed", color: "#3E5BA1" },
      { label: "Sariq toifa", key: "emp.yellow", color: "#F26A1B" },
      { label: "Band bo'lmaganlar", key: "emp.none", color: "#539883" },
    ],
    facts: [
      { label: "Jami", key: "grad.total" },
      { label: "Bandlar", key: "emp.employed" },
      { label: "Sariq toifa", key: "emp.yellow" },
    ],
  },
  {
    id: "infrastructure",
    href: "/korsatkichlar/infratuzilma",
    title: "Infratuzilma",
    subtitle: "Binolar, o'quv o'rinlari, jihozlar, yotoqxonalar",
    value: (v) => (has(v, "bld.total") ? v["bld.total"] : null),
    unit: "o'quv binosi",
    facts: [
      { label: "O'quv o'rinlari", key: "seats.total" },
      { label: "Yotoqxona o'rinlari", key: "dorm.beds" },
      { label: "Kompyuterlar", key: "eq.pc" },
      { label: "Interaktiv panellar", key: "eq.panel" },
      { label: "O'quv adabiyotlari", key: "eq.books" },
    ],
  },
  {
    id: "university",
    href: "/korsatkichlar/universitet",
    title: "Universitet",
    subtitle: "Fakultetlar, kafedralar va yo'nalishlar",
    value: (v) =>
      has(v, "org.faculties") && has(v, "org.departments")
        ? `${v["org.faculties"]} / ${v["org.departments"]}`
        : null,
    unit: "fakultet / kafedra",
    facts: [
      { label: "Bakalavr ta'lim yo'nalishlari", key: "programs.total" },
      { label: "Magistratura mutaxassisliklari", key: "programs.master" },
      { label: "Doktorantura ixtisosliklari", key: "programs.doc" },
      { label: "QS Asia University Rankings", key: "rank.qs_asia" },
      { label: "GreenMetric World Ranking", key: "rank.green" },
    ],
  },
];

/**
 * The faculty count comes next to `values` (counted from the faculty list), so it is the one the
 * cards read. The panel's own `org.faculties` row is not used: it holds a different figure.
 */
export function panelValues(panel: PanelHomeResponse): Record<string, number> {
  const v = { ...panel.values };
  if (panel.faculties > 0) v["org.faculties"] = panel.faculties;
  else delete v["org.faculties"];
  if (typeof v["sci.potential"] === "number") v["sci.potential"] = Math.round(v["sci.potential"]);
  return v;
}
