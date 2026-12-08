/**
 * Synthetic month-by-month shapes of the sample figures, September to August. They are not
 * university statistics: only attendance has monthly sample data of its own, the rest is spread
 * from the yearly figure.
 */
export const MONTHS = ["Sen", "Okt", "Noy", "Dek", "Yan", "Fev", "Mar", "Apr", "May", "Iyn", "Iyl", "Avg"];

/** Share of a year's total falling in each month, for things counted as they happen. */
export const FLOW_WEIGHTS: Record<string, number[]> = {
  admission: [55, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 42],
  graduation: [0, 0, 0, 0, 3, 0, 0, 0, 0, 85, 12, 0],
  publications: [7, 8, 9, 12, 6, 8, 9, 10, 11, 11, 5, 4],
  property: [7, 8, 9, 14, 5, 7, 9, 10, 11, 12, 4, 4],
  medals: [6, 10, 11, 9, 5, 10, 12, 13, 14, 6, 2, 2],
  events: [11, 10, 10, 9, 7, 9, 11, 10, 11, 6, 3, 3],
  income: [14, 9, 7, 8, 6, 10, 8, 7, 7, 8, 7, 9],
  expenses: [9, 8, 8, 11, 7, 8, 8, 8, 9, 10, 7, 7],
  investment: [6, 7, 8, 12, 4, 5, 8, 10, 11, 11, 10, 8],
};

/** Offsets in points from the yearly rate, September to May; they cancel out. */
export const RATE_OFFSETS: Record<string, number[]> = {
  performance: [1, 1, 0, -1, -2, 0, 1, 0, 0],
};
