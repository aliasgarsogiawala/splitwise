export const currencies = [
  ["INR", "Indian rupee"],
  ["USD", "US dollar"],
  ["EUR", "Euro"],
  ["GBP", "British pound"],
  ["AED", "UAE dirham"],
  ["AUD", "Australian dollar"],
  ["CAD", "Canadian dollar"],
  ["CHF", "Swiss franc"],
  ["CNY", "Chinese yuan"],
  ["EGP", "Egyptian pound"],
  ["GEL", "Georgian lari"],
  ["HKD", "Hong Kong dollar"],
  ["IDR", "Indonesian rupiah"],
  ["JPY", "Japanese yen"],
  ["KRW", "South Korean won"],
  ["LKR", "Sri Lankan rupee"],
  ["MYR", "Malaysian ringgit"],
  ["NPR", "Nepalese rupee"],
  ["NZD", "New Zealand dollar"],
  ["OMR", "Omani rial"],
  ["PHP", "Philippine peso"],
  ["QAR", "Qatari riyal"],
  ["SAR", "Saudi riyal"],
  ["SGD", "Singapore dollar"],
  ["THB", "Thai baht"],
  ["TRY", "Turkish lira"],
  ["VND", "Vietnamese dong"],
  ["ZAR", "South African rand"],
] as const;

const noDecimals = new Set(["JPY", "KRW", "VND"]);
const threeDecimals = new Set(["OMR"]);

/** The largest amount one entry can hold, in minor units. */
export const MAX_AMOUNT = 100_000_000_000;

export function isCurrency(code: unknown): code is string {
  return currencies.some(([known]) => known === code);
}

export function decimals(currency: string) {
  if (noDecimals.has(currency)) return 0;
  return threeDecimals.has(currency) ? 3 : 2;
}

export function formatMoney(minor: number, currency: string) {
  const places = decimals(currency);
  const unit = 10 ** places;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: minor % unit === 0 ? 0 : places,
    maximumFractionDigits: places,
  }).format(minor / unit);
}

/** Minor units as plain text for an input, e.g. 1250 becomes "12.50". */
export function toInput(minor: number, currency: string) {
  const places = decimals(currency);
  const unit = 10 ** places;
  return minor % unit === 0
    ? String(minor / unit)
    : (minor / unit).toFixed(places);
}

/**
 * Typed text to minor units, or null when it isn't an amount. Some phone
 * keypads only offer a comma for decimals, so "12,5" counts as 12.5 while
 * "1,200" and "1,20,000" keep their thousands.
 */
export function parseMoney(text: string, currency: string): number | null {
  const places = decimals(currency);
  let value = text.replace(/\s/g, "");
  if (!value.includes(".") && /^\d*,\d{1,2}$/.test(value) && places > 0) {
    value = value.replace(",", ".");
  }
  value = value.replaceAll(",", "");
  const match = /^(\d*)(?:\.(\d*))?$/.exec(value);
  if (!match || !/\d/.test(value)) return null;
  const fraction = match[2] ?? "";
  if (fraction.length > places) return null;
  const minor =
    Number(match[1] || "0") * 10 ** places +
    Number(fraction.padEnd(places, "0") || "0");
  return minor <= MAX_AMOUNT ? minor : null;
}
