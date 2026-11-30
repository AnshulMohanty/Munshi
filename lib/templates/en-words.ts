/**
 * Amounts in English words, Indian system (crore / lakh / thousand / hundred),
 * as written in Indian court documents and on cheques:
 * 350000 → "Rupees Three Lakh Fifty Thousand Only".
 */

const ONES = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function below100(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

/** Integer → English words, Indian system. 4500000 → "Forty Five Lakh" */
export function numberToEnglishWords(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n < 100) return below100(n);
  const out: string[] = [];
  const crore = Math.floor(n / 1e7);
  n %= 1e7;
  const lakh = Math.floor(n / 1e5);
  n %= 1e5;
  const thousand = Math.floor(n / 1e3);
  n %= 1e3;
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  if (crore) out.push(`${numberToEnglishWords(crore)} Crore`);
  if (lakh) out.push(`${below100(lakh)} Lakh`);
  if (thousand) out.push(`${below100(thousand)} Thousand`);
  if (hundred) out.push(`${ONES[hundred]} Hundred`);
  if (rest) out.push(below100(rest));
  return out.join(" ");
}

/** "45,00,000", "₹3,50,000/-", "Rs. 92,500" or 350000 → a number (NaN when unreadable). */
export function parseRupees(x: number | string): number {
  if (typeof x === "number") return x;
  const clean = x.replace(/rs\.?|inr|₹|\/-|,|\s/gi, "");
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
}

/** "Rupees Three Lakh Fifty Thousand Only"; paise are spelt out when present. Empty when unreadable. */
export function amountToEnglishWords(x: number | string): string {
  const n = Math.abs(parseRupees(x));
  if (!Number.isFinite(n)) return "";
  const total = Math.round(n * 100);
  const rupees = Math.floor(total / 100);
  const paise = total % 100;
  const head = `Rupees ${numberToEnglishWords(rupees)}`;
  return paise ? `${head} and ${below100(paise)} Paise Only` : `${head} Only`;
}
