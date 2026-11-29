/**
 * Calendar maths on plain ISO dates (YYYY-MM-DD), computed in UTC so the
 * result never shifts with the server's or browser's timezone.
 */
export type ISODate = string;

const DAY_MS = 86_400_000;

export function isISODate(s: unknown): s is ISODate {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export function toUTC(iso: ISODate): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function fromUTC(ms: number): ISODate {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function makeISO(y: number, m: number, d: number): ISODate | null {
  if (m < 1 || m > 12 || d < 1) return null;
  if (d > daysInMonth(y, m)) return null;
  return fromUTC(Date.UTC(y, m - 1, d));
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addDays(iso: ISODate, n: number): ISODate {
  return fromUTC(toUTC(iso) + n * DAY_MS);
}

/** Calendar-month arithmetic; clamps to the last day when the target month is shorter. */
export function addMonths(iso: ISODate, n: number): ISODate {
  const [y, m, d] = iso.split("-").map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const nd = Math.min(d, daysInMonth(ny, nm));
  return fromUTC(Date.UTC(ny, nm - 1, nd));
}

/** Whole days from a to b (positive when b is later). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b) - toUTC(a)) / DAY_MS);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(iso: ISODate): number {
  return new Date(toUTC(iso)).getUTCDay();
}

export function cmp(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export const EN_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export const EN_MONTHS_SHORT = EN_MONTHS.map((m) => m.slice(0, 3));
export const HI_MONTHS = [
  "जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून",
  "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर",
];
export const EN_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const HI_WEEKDAYS = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];

function parts(iso: ISODate) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
}

/** 14.10.2026, the usual style inside Indian court documents */
export function fmtDot(iso: ISODate): string {
  const { y, m, d } = parts(iso);
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
}

/** 14 अक्टूबर 2026 */
export function fmtHi(iso: ISODate, withYear = true): string {
  const { y, m, d } = parts(iso);
  return withYear ? `${d} ${HI_MONTHS[m - 1]} ${y}` : `${d} ${HI_MONTHS[m - 1]}`;
}

/** 14 Oct 2026 */
export function fmtShort(iso: ISODate, withYear = true): string {
  const { y, m, d } = parts(iso);
  return withYear ? `${d} ${EN_MONTHS_SHORT[m - 1]} ${y}` : `${d} ${EN_MONTHS_SHORT[m - 1]}`;
}

/** 14 October 2026 */
export function fmtLong(iso: ISODate): string {
  const { y, m, d } = parts(iso);
  return `${d} ${EN_MONTHS[m - 1]} ${y}`;
}

/** "14 October", used in spoken Hinglish replies */
export function fmtSpoken(iso: ISODate): string {
  const { m, d } = parts(iso);
  return `${d} ${EN_MONTHS[m - 1]}`;
}
