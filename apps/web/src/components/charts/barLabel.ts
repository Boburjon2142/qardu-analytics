import { formatNumber } from "@/lib/formatters";

/**
 * Value printed on a bar. Recharts wraps label text at ordinary spaces, which split "1 470"
 * over two lines, so the spaces are made non-breaking.
 */
export const barLabel = (value: number) => formatNumber(value).replace(/\s/g, "\u00a0");
