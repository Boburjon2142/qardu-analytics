/**
 * Synthetic sample figures about the university's library, premises and laboratories, 2020/21 – 2024/25.
 * Not university data; the indicator list and every value still need the university's approval.
 */
export const UNIVERSITY_FACTS_MOCK = {
  library: {
    bookStock: [602000, 624000, 648000, 667000, 685000],
    electronicResources: [21400, 26800, 31900, 37300, 42500],
  },
  assets: {
    classrooms: [278, 286, 295, 304, 312],
    computers: [1380, 1560, 1760, 1950, 2150],
    sportsFacilities: [11, 12, 12, 13, 14],
  },
  laboratories: {
    teaching: [46, 49, 52, 55, 58],
    research: [11, 12, 14, 16, 18],
    computer: [7, 8, 8, 9, 10],
  },
};

/**
 * 2020/21 and 2021/22 of the figures that are otherwise counted from the dashboard dataset,
 * which starts in 2022/23. Keyed by the label of the figure.
 */
export const COUNTED_EARLIER_YEARS: Record<string, [number, number]> = {
  "Ilmiy darajali o'qituvchilar ulushi": [38, 39],
  "Fan doktorlari": [62, 68],
  "Falsafa doktorlari": [352, 388],
  "Professor va dotsentlar": [352, 371],
};

/** Synthetic make-up of the two library stocks; each year's total is split in these proportions. */
export const LIBRARY_TYPES_MOCK: Record<"bookStock" | "electronicResources", [string, number][]> = {
  bookStock: [
    ["O'quv adabiyotlari", 398000],
    ["Ilmiy adabiyotlar", 142000],
    ["Badiiy adabiyotlar", 96000],
    ["Davriy nashrlar", 49000],
  ],
  electronicResources: [
    ["Elektron darsliklar", 18600],
    ["Elektron ilmiy maqolalar", 14200],
    ["Dissertatsiya va avtoreferatlar", 5900],
    ["Audio va video materiallar", 3800],
  ],
};

