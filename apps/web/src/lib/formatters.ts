/**
 * Number formatter: a space between thousands and a dot before decimals, e.g. "24 500" and "18.6".
 * The separators are fixed instead of taken from the locale, because the server and the browser
 * disagree about the decimal mark for "uz-UZ" and React then fails to hydrate.
 */
const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});

export function formatNumber(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) {
    return "0";
  }
  return numberFormatter.format(value).replace(/,/g, " ");
}

export function formatPercentage(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) {
    return "0%";
  }
  return `${Number(value.toFixed(1))}%`;
}

export function formatCurrencyUZS(value: number): string {
  return `${formatNumber(value)} so'm`;
}
