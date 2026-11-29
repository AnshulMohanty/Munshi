/**
 * Hindi number handling for legal drafting:
 *  - amounts in words in the Indian system (crore / lakh / hazaar / sau)
 *  - Indian digit grouping (3,50,000)
 *  - parsing amounts the way advocates actually say them
 *    ("saadhe teen lakh", "3 lakh 75 hazaar", "तीन लाख पचास हज़ार")
 */

// 0–99 in Hindi. Indian number names are irregular, so this is a lookup table, not a rule.
export const HI_NUMBERS: string[] = [
  "शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ",
  "दस", "ग्यारह", "बारह", "तेरह", "चौदह", "पंद्रह", "सोलह", "सत्रह", "अठारह", "उन्नीस",
  "बीस", "इक्कीस", "बाईस", "तेईस", "चौबीस", "पच्चीस", "छब्बीस", "सत्ताईस", "अट्ठाईस", "उनतीस",
  "तीस", "इकतीस", "बत्तीस", "तैंतीस", "चौंतीस", "पैंतीस", "छत्तीस", "सैंतीस", "अड़तीस", "उनतालीस",
  "चालीस", "इकतालीस", "बयालीस", "तैंतालीस", "चौवालीस", "पैंतालीस", "छियालीस", "सैंतालीस", "अड़तालीस", "उनचास",
  "पचास", "इक्यावन", "बावन", "तिरपन", "चौवन", "पचपन", "छप्पन", "सत्तावन", "अट्ठावन", "उनसठ",
  "साठ", "इकसठ", "बासठ", "तिरसठ", "चौंसठ", "पैंसठ", "छियासठ", "सड़सठ", "अड़सठ", "उनहत्तर",
  "सत्तर", "इकहत्तर", "बहत्तर", "तिहत्तर", "चौहत्तर", "पचहत्तर", "छिहत्तर", "सतहत्तर", "अठहत्तर", "उन्यासी",
  "अस्सी", "इक्यासी", "बयासी", "तिरासी", "चौरासी", "पचासी", "छियासी", "सत्तासी", "अट्ठासी", "नवासी",
  "नब्बे", "इक्यानवे", "बानवे", "तिरानवे", "चौरानवे", "पचानवे", "छियानवे", "सत्तानवे", "अट्ठानवे", "निन्यानवे",
];

/** Integer → Hindi words, Indian system. 350000 → "तीन लाख पचास हज़ार" */
export function numberToHindiWords(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n < 100) return HI_NUMBERS[n];
  const out: string[] = [];
  const crore = Math.floor(n / 1e7);
  n %= 1e7;
  const lakh = Math.floor(n / 1e5);
  n %= 1e5;
  const thousand = Math.floor(n / 1e3);
  n %= 1e3;
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  if (crore) out.push(`${numberToHindiWords(crore)} करोड़`);
  if (lakh) out.push(`${HI_NUMBERS[lakh]} लाख`);
  if (thousand) out.push(`${HI_NUMBERS[thousand]} हज़ार`);
  if (hundred) out.push(`${HI_NUMBERS[hundred]} सौ`);
  if (rest) out.push(HI_NUMBERS[rest]);
  return out.join(" ");
}

/** "तीन लाख पचास हज़ार रुपये मात्र" */
export function amountToHindiWords(n: number): string {
  return `${numberToHindiWords(n)} रुपये मात्र`;
}

/** 350000 → "3,50,000" */
export function formatINR(n: number): string {
  const s = String(Math.floor(Math.abs(n)));
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}

const DEV_DIGITS = "०१२३४५६७८९";
export function devanagariToAsciiDigits(s: string): string {
  return s.replace(/[०-९]/g, (c) => String(DEV_DIGITS.indexOf(c)));
}
export function asciiToDevanagariDigits(s: string): string {
  return s.replace(/[0-9]/g, (c) => DEV_DIGITS[Number(c)]);
}

/** Romanised Hindi number words (common spellings Wispr Flow / people produce). */
const ROMAN_NUMBERS: Record<string, number> = {
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, paach: 5,
  chhah: 6, chhe: 6, chah: 6, che: 6, chhai: 6, saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, das: 10,
  gyarah: 11, gyara: 11, barah: 12, bara: 12, terah: 13, tera: 13, chaudah: 14, chauda: 14, chodah: 14,
  pandrah: 15, pandra: 15, solah: 16, sola: 16, satrah: 17, satra: 17, atharah: 18, athara: 18,
  unnis: 19, unees: 19, bees: 20, bis: 20, ikkis: 21, bais: 22, baees: 22, teis: 23, tees: 30, tis: 30,
  chaubis: 24, chaubees: 24, pachchis: 25, pachees: 25, pachis: 25, chhabbis: 26, sattais: 27,
  atthais: 28, untis: 29, ikattis: 31, battis: 32, taintis: 33, chauntis: 34, paintis: 35, chhattis: 36,
  saintis: 37, adtis: 38, artis: 38, untalis: 39, chalis: 40, chaalis: 40, iktalis: 41, byalis: 42,
  taintalis: 43, chauvalis: 44, paintalis: 45, chhiyalis: 46, saintalis: 47, adtalis: 48, unchas: 49,
  pachas: 50, pachaas: 50, ikyavan: 51, bavan: 52, tirpan: 53, chauvan: 54, pachpan: 55, chhappan: 56,
  sattavan: 57, atthavan: 58, unsath: 59, saath: 60, sath: 60, iksath: 61, basath: 62, tirsath: 63,
  chaunsath: 64, painsath: 65, chhiyasath: 66, sadsath: 67, adsath: 68, unhattar: 69, sattar: 70,
  ikhattar: 71, bahattar: 72, tihattar: 73, chauhattar: 74, pachattar: 75, pachhattar: 75,
  pachahattar: 75, chhihattar: 76, sathattar: 77, athattar: 78, unyasi: 79, assi: 80, ikyasi: 81,
  bayasi: 82, tirasi: 83, chaurasi: 84, pachasi: 85, chhiyasi: 86, sattasi: 87, atthasi: 88,
  navasi: 89, nabbe: 90, ikyanve: 91, banve: 92, tiranve: 93, chauranve: 94, pachanve: 95,
  chhiyanve: 96, sattanve: 97, atthanve: 98, ninyanve: 99,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

const DEVANAGARI_NUMBERS: Record<string, number> = Object.fromEntries(
  HI_NUMBERS.map((w, i) => [w, i] as const).concat([
    ["पांच", 5], ["छः", 6], ["छे", 6], ["पन्द्रह", 15], ["हजार", -1],
  ]).filter(([, v]) => v >= 0),
);

const MULTIPLIERS: Record<string, number> = {
  crore: 1e7, karod: 1e7, karor: 1e7, cr: 1e7, "करोड़": 1e7, "करोड": 1e7,
  lakh: 1e5, lac: 1e5, lakhs: 1e5, laakh: 1e5, lacs: 1e5, "लाख": 1e5,
  hazaar: 1e3, hazar: 1e3, hajar: 1e3, hajaar: 1e3, thousand: 1e3, k: 1e3, "हज़ार": 1e3, "हजार": 1e3,
  sau: 100, hundred: 100, "सौ": 100,
};

const FRACTION_PREFIX: Record<string, number> = {
  saadhe: 0.5, sadhe: 0.5, saade: 0.5, "साढ़े": 0.5, "साढे": 0.5,
  sava: 0.25, sawa: 0.25, "सवा": 0.25,
  paune: -0.25, pone: -0.25, "पौने": -0.25,
};
const FRACTION_WORDS: Record<string, number> = {
  dedh: 1.5, derh: 1.5, "डेढ़": 1.5, "डेढ": 1.5,
  dhai: 2.5, dhaai: 2.5, "ढाई": 2.5,
};

function tokenValue(tok: string): number | null {
  const clean = tok.replace(/,/g, "");
  if (/^\d+(\.\d+)?$/.test(clean)) return Number(clean);
  if (tok in ROMAN_NUMBERS) return ROMAN_NUMBERS[tok];
  if (tok in DEVANAGARI_NUMBERS) return DEVANAGARI_NUMBERS[tok];
  if (tok in FRACTION_WORDS) return FRACTION_WORDS[tok];
  return null;
}

export function tokenize(text: string): string[] {
  return devanagariToAsciiDigits(text)
    .toLowerCase()
    .replace(/₹|rs\.?|inr/g, " ")
    .replace(/(\d)\s*(lakh|lac|crore|cr|k)\b/g, "$1 $2")
    .split(/[\s/।|!?;:()"“”'‘’]+/)
    .map((t) => t.replace(/^[.,-]+|[.,-]+$/g, ""))
    .filter(Boolean);
}

/**
 * Find the first money amount in a spoken sentence.
 * Requires either a multiplier word (lakh, hazaar …) or a plain figure of 3+ digits,
 * so words like "do" ("bana do") are never read as the number 2.
 */
export function parseSpokenAmount(text: string): number | null {
  const toks = tokenize(text);
  for (let i = 0; i < toks.length; i++) {
    const res = readAmountAt(toks, i);
    if (res !== null) return res;
  }
  return null;
}

function readAmountAt(toks: string[], start: number): number | null {
  let total = 0;
  let current = 0;
  let frac = 0;
  let sawMultiplier = false;
  let sawNumber = false;
  let i = start;
  for (; i < toks.length; i++) {
    const t = toks[i];
    if (t in FRACTION_PREFIX) {
      frac = FRACTION_PREFIX[t];
      continue;
    }
    if (t in MULTIPLIERS) {
      if (!sawNumber && !frac) break;
      const value = (current || 1) + frac;
      total += value * MULTIPLIERS[t];
      current = 0;
      frac = 0;
      sawMultiplier = true;
      continue;
    }
    if (t === "aur" || t === "and" || t === "और") {
      if (sawMultiplier) continue;
      break;
    }
    const v = tokenValue(t);
    if (v === null) break;
    if (current && !sawMultiplier) break; // "3 4" is not an amount
    current = v;
    sawNumber = true;
  }
  if (sawMultiplier) {
    total += current;
    return Math.round(total);
  }
  // Plain figure such as 350000 or 3,50,000
  const raw = toks[start]?.replace(/,/g, "");
  if (raw && /^\d{3,}$/.test(raw)) return Number(raw);
  return null;
}

/** Parse a standalone number word or digits (used for day-of-month like "chaudah"). */
export function parseSmallNumber(tok: string): number | null {
  const v = tokenValue(devanagariToAsciiDigits(tok.toLowerCase()));
  return v !== null && Number.isInteger(v) ? v : null;
}
