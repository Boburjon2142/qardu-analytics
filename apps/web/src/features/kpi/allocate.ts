/**
 * Splits `total` into whole parts in proportion to `weights` (largest remainder), every part at
 * least `min`. The parts always add up to `total` exactly.
 */
export function allocate(total: number, weights: number[], min = 0): number[] {
  const rest = total - min * weights.length;
  if (rest < 0) throw new Error("allocate: total is smaller than the minimum shares");
  const sum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((weight) => (rest * weight) / sum);
  const parts = raw.map(Math.floor);
  const missing = rest - parts.reduce((a, b) => a + b, 0);
  raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index)
    .slice(0, missing)
    .forEach(({ index }) => (parts[index] += 1));
  return parts.map((part) => part + min);
}

/** Percentage with one decimal. */
export const percent = (part: number, whole: number) =>
  whole > 0 ? Number(((part / whole) * 100).toFixed(1)) : 0;
