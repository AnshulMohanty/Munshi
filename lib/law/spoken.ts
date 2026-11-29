/**
 * Dates the way Indian advocates say them:
 * "14 October", "chaudah October", "14 अक्टूबर", "14/10/2026", "18 ko",
 * "aaj", "kal", "parso", "agle somvaar".
 */
import { addDays, cmp, makeISO, weekday, type ISODate } from "./dates";
import { devanagariToAsciiDigits, parseSmallNumber } from "./hindi";

const MONTH_ALIASES: [number, string[]][] = [
  [1, ["january", "jan", "janvari", "janwari", "जनवरी"]],
  [2, ["february", "feb", "farvari", "farwari", "फ़रवरी", "फरवरी"]],
  [3, ["march", "mar", "maarch", "मार्च"]],
  [4, ["april", "apr", "aprail", "अप्रैल", "अप्रेल"]],
  [5, ["may", "मई"]],
  [6, ["june", "jun", "joon", "जून"]],
  [7, ["july", "jul", "julai", "जुलाई"]],
  [8, ["august", "aug", "agast", "अगस्त"]],
  [9, ["september", "sept", "sep", "sitambar", "sitamber", "सितंबर", "सितम्बर"]],
  [10, ["october", "oct", "aktubar", "aktoobar", "oktober", "अक्टूबर", "अक्तूबर"]],
  [11, ["november", "nov", "navambar", "navamber", "नवंबर", "नवम्बर"]],
  [12, ["december", "dec", "disambar", "disamber", "दिसंबर", "दिसम्बर"]],
];
const MONTH_LOOKUP = new Map<string, number>();
for (const [m, names] of MONTH_ALIASES) for (const n of names) MONTH_LOOKUP.set(n, m);
const MONTH_ALT = [...MONTH_LOOKUP.keys()].sort((a, b) => b.length - a.length).join("|");

const DAY_WORDS = [
  "ek", "do", "teen", "char", "chaar", "paanch", "panch", "chhah", "chhe", "saat", "aath", "nau", "das",
  "gyarah", "barah", "terah", "chaudah", "chauda", "pandrah", "pandra", "solah", "satrah", "atharah", "unnis",
  "bees", "ikkis", "bais", "teis", "chaubis", "pachchis", "pachees", "chhabbis", "sattais", "atthais", "untis",
  "tees", "ikattis", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
];
const DAY_ALT = `\\d{1,2}|${DAY_WORDS.sort((a, b) => b.length - a.length).join("|")}`;

const WEEKDAYS: [number, string[]][] = [
  [0, ["ravivaar", "raviwar", "itvaar", "itwar", "sunday", "रविवार", "इतवार"]],
  [1, ["somvaar", "somwar", "monday", "सोमवार"]],
  [2, ["mangalvaar", "mangalwar", "tuesday", "मंगलवार"]],
  [3, ["budhvaar", "budhwar", "wednesday", "बुधवार"]],
  [4, ["guruvaar", "guruwar", "brihaspativar", "thursday", "गुरुवार", "बृहस्पतिवार"]],
  [5, ["shukravaar", "shukrawar", "friday", "शुक्रवार"]],
  [6, ["shanivaar", "shaniwar", "saturday", "शनिवार"]],
];
const WD_LOOKUP = new Map<string, number>();
for (const [d, names] of WEEKDAYS) for (const n of names) WD_LOOKUP.set(n, d);
const WD_ALT = [...WD_LOOKUP.keys()].sort((a, b) => b.length - a.length).join("|");

const L = "(?<![\\p{L}\\p{M}\\p{N}])";
const R = "(?![\\p{L}\\p{M}\\p{N}])";

export type RelKind = "today" | "kal" | "tomorrow" | "yesterday" | "parso" | "weekday";

export interface DateMention {
  start: number;
  end: number;
  text: string;
  day: number | null;
  month: number | null;
  year: number | null;
  rel?: RelKind;
  weekday?: number;
}

/** All date mentions in order of appearance. */
export function findDates(input: string): DateMention[] {
  const text = devanagariToAsciiDigits(input).toLowerCase();
  const found: DateMention[] = [];
  const taken = (s: number, e: number) => found.some((f) => s < f.end && e > f.start);
  const push = (m: DateMention) => { if (!taken(m.start, m.end)) found.push(m); };

  // dd.mm.yyyy · dd/mm/yyyy · dd-mm-yyyy
  for (const m of text.matchAll(new RegExp(`${L}(\\d{1,2})[./-](\\d{1,2})[./-](\\d{2,4})${R}`, "gu"))) {
    let y = Number(m[3]);
    if (y < 100) y += 2000;
    push({ start: m.index!, end: m.index! + m[0].length, text: m[0], day: Number(m[1]), month: Number(m[2]), year: y });
  }
  // 14 October [2026] · chaudah October · 14th oct
  for (const m of text.matchAll(new RegExp(`${L}(${DAY_ALT})(?:st|nd|rd|th)?\\s*(?:ko\\s+|को\\s+)?(${MONTH_ALT})${R}(?:\\s*,?\\s*(\\d{4})${R})?`, "gu"))) {
    const day = /^\d+$/.test(m[1]) ? Number(m[1]) : parseSmallNumber(m[1]);
    if (!day) continue;
    push({ start: m.index!, end: m.index! + m[0].length, text: m[0], day, month: MONTH_LOOKUP.get(m[2])!, year: m[3] ? Number(m[3]) : null });
  }
  // October 14 [2026]
  for (const m of text.matchAll(new RegExp(`${L}(${MONTH_ALT})\\s+(\\d{1,2})${R}(?:\\s*,?\\s*(\\d{4})${R})?`, "gu"))) {
    push({ start: m.index!, end: m.index! + m[0].length, text: m[0], day: Number(m[2]), month: MONTH_LOOKUP.get(m[1])!, year: m[3] ? Number(m[3]) : null });
  }
  // "18 ko", "18 tareekh"
  for (const m of text.matchAll(new RegExp(`${L}(\\d{1,2})\\s*(?:ko|tareekh|tarikh|तारीख|को)${R}`, "gu"))) {
    const day = Number(m[1]);
    if (day >= 1 && day <= 31) push({ start: m.index!, end: m.index! + m[1].length, text: m[1], day, month: null, year: null });
  }
  // agle somvaar · next monday
  for (const m of text.matchAll(new RegExp(`${L}(?:agle|agla|next|अगले|अगला|aane wale)\\s+(${WD_ALT})${R}`, "gu"))) {
    push({ start: m.index!, end: m.index! + m[0].length, text: m[0], day: null, month: null, year: null, rel: "weekday", weekday: WD_LOOKUP.get(m[1]) });
  }
  // aaj · kal · parso · tomorrow · yesterday
  const rels: [RegExp, RelKind][] = [
    [new RegExp(`${L}(?:aaj|aj|today|आज)${R}`, "gu"), "today"],
    [new RegExp(`${L}(?:kal|कल)${R}`, "gu"), "kal"],
    [new RegExp(`${L}(?:tomorrow)${R}`, "gu"), "tomorrow"],
    [new RegExp(`${L}(?:yesterday)${R}`, "gu"), "yesterday"],
    [new RegExp(`${L}(?:parso|parson|parsoon|परसों|परसो)${R}`, "gu"), "parso"],
  ];
  for (const [re, rel] of rels) {
    for (const m of text.matchAll(re)) {
      push({ start: m.index!, end: m.index! + m[0].length, text: m[0], day: null, month: null, year: null, rel });
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

export interface ResolveOpts {
  asOf: ISODate;
  prefer: "past" | "future";
  /** for "18 ko": the related date whose month to borrow */
  ref?: ISODate | null;
}

export function resolveDate(m: DateMention, o: ResolveOpts): ISODate | null {
  const [ay, am] = o.asOf.split("-").map(Number);
  if (m.rel) {
    switch (m.rel) {
      case "today": return o.asOf;
      case "tomorrow": return addDays(o.asOf, 1);
      case "yesterday": return addDays(o.asOf, -1);
      case "kal": return addDays(o.asOf, o.prefer === "future" ? 1 : -1);
      case "parso": return addDays(o.asOf, o.prefer === "future" ? 2 : -2);
      case "weekday": {
        let d = addDays(o.asOf, 1);
        for (let i = 0; i < 7 && weekday(d) !== m.weekday; i++) d = addDays(d, 1);
        return d;
      }
    }
  }
  if (!m.day) return null;
  if (m.month && m.year) return makeISO(m.year, m.month, m.day);
  if (m.month) {
    const candidates = [ay - 1, ay, ay + 1]
      .map((y) => makeISO(y, m.month!, m.day!))
      .filter((d): d is ISODate => !!d);
    if (o.prefer === "past") {
      const past = candidates.filter((d) => cmp(d, addDays(o.asOf, 3)) <= 0);
      return past[past.length - 1] ?? candidates[0];
    }
    return candidates.find((d) => cmp(d, o.asOf) >= 0) ?? candidates[candidates.length - 1];
  }
  // day only
  if (o.ref) {
    const [ry, rm, rd] = o.ref.split("-").map(Number);
    if (m.day >= rd) return makeISO(ry, rm, m.day);
    return rm === 12 ? makeISO(ry + 1, 1, m.day) : makeISO(ry, rm + 1, m.day);
  }
  const same = makeISO(ay, am, m.day);
  if (!same) return null;
  if (o.prefer === "past" && cmp(same, o.asOf) > 0) return am === 1 ? makeISO(ay - 1, 12, m.day) : makeISO(ay, am - 1, m.day);
  if (o.prefer === "future" && cmp(same, o.asOf) < 0) return am === 12 ? makeISO(ay + 1, 1, m.day) : makeISO(ay, am + 1, m.day);
  return same;
}

export function isRelative(m: DateMention): boolean {
  return !!m.rel;
}
