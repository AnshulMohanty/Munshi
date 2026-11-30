/**
 * Offline case-card extractor. Reads an advocate–client meeting transcript
 * (Hindi, Hinglish or English) and fills the Section 138 case card. Every fact
 * carries the transcript line it came from. Deterministic and needs no API key;
 * the AI intake route does the same job when a key is configured.
 */
import { fmtShort, type ISODate } from "../law/dates";
import { devanagariToAsciiDigits, formatINR, parseSmallNumber, parseSpokenAmount } from "../law/hindi";
import { findDates, resolveDate, type DateMention } from "../law/spoken";
import { lookupPlace, nameKind, toDevanagari, toRoman } from "../i18n/translit";
import { FIELDS, type Evidence, type Fact, type Facts, type FieldKey, type TranscriptLine } from "../types";

export interface ExtractOpts {
  asOf: ISODate;
  /** meeting title from the notetaker ("Ramesh Gupta · cheque bounce"); completes a surname-only client name */
  meetingTitle?: string;
  /** client's name if already known (Roman or Devanagari) */
  clientName?: string;
}

export interface ExtractResult {
  facts: Partial<Facts>;
  /** client's name in Roman script */
  clientName: string;
  clientNameHi: string;
  accusedNameHi: string;
  /** "Gupta vs Verma" */
  title: string;
  aliases: string[];
  /** one-paragraph English summary of what the meeting established */
  summary: string;
  /** case-card fields the meeting did not settle, in card order */
  missing: FieldKey[];
  lang: "hi" | "mixed" | "en";
}

type Role = "advocate" | "client";
type Party = "complainant" | "accused";

/* ----------------------------------------------------------------- helpers */

const DEV = /[ऀ-ॿ]/;
const L = "(?<![\\p{L}\\p{M}\\p{N}])";
const R = "(?![\\p{L}\\p{M}\\p{N}])";

/** whole-word alternation, Unicode aware (Devanagari has no \b) */
function rx(alts: string, flags = "gu"): RegExp {
  return new RegExp(`${L}(?:${alts})${R}`.normalize("NFC"), flags);
}

/** RegExp.test without the lastIndex state a global regex carries between calls */
function has(re: RegExp, s: string): boolean {
  re.lastIndex = 0;
  const r = re.test(s);
  re.lastIndex = 0;
  return r;
}

function lowerSame(s: string): string {
  const l = s.toLowerCase();
  if (l.length === s.length) return l;
  return [...s].map((c) => (c.toLowerCase().length === c.length ? c.toLowerCase() : c)).join("");
}

function titleWord(w: string): string {
  return w && /^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w;
}

const ABBREV = /^(rs|no|nos|mr|mrs|ms|dr|smt|shri|sri|st|vs|adv|ltd|co|a\/c|s\/o|d\/o|w\/o|r\/o|[a-z]|स्व)$/;

interface Span {
  start: number;
  end: number;
}

function sentenceSpans(text: string): Span[] {
  const out: Span[] = [];
  let from = 0;
  for (const m of text.matchAll(/([.?!।]+)(\s+|$)/g)) {
    const end = m.index! + m[1].length;
    if (m[1] === ".") {
      const lastWord = text.slice(from, m.index!).split(/\s+/).pop()?.toLowerCase() ?? "";
      if (ABBREV.test(lastWord)) continue;
    }
    if (/^\.{2,}$/.test(m[1])) continue;
    pushTrimmed(out, text, from, end);
    from = m.index! + m[0].length;
  }
  pushTrimmed(out, text, from, text.length);
  return out;
}

function pushTrimmed(out: Span[], text: string, s: number, e: number) {
  while (s < e && /\s/.test(text[s])) s++;
  while (e > s && /\s/.test(text[e - 1])) e--;
  if (e > s) out.push({ start: s, end: e });
}

/** clause pieces inside a sentence: split at commas, semicolons, dashes, "…" and before "aur" / "और" / "and" */
function chunkSpans(text: string, s: number, e: number): Span[] {
  const out: Span[] = [];
  let from = s;
  const re = /[;–—…]|[,:](?!\d)|\.{2,}|\s(?=(?:aur|और|and)\s)/giu;
  re.lastIndex = s;
  for (let m = re.exec(text); m && m.index < e; m = re.exec(text)) {
    pushTrimmed(out, text, from, m.index + m[0].length);
    from = m.index + m[0].length;
  }
  pushTrimmed(out, text, from, e);
  return out;
}

/* ------------------------------------------------------------- vocabulary */

const MONTH_WORDS =
  "january|jan|janvari|janwari|february|feb|farvari|farwari|march|mar|maarch|april|apr|aprail|may|june|jun|joon|" +
  "july|jul|julai|august|aug|agast|september|sept|sep|sitambar|sitamber|october|oct|aktubar|aktoobar|oktober|" +
  "november|nov|navambar|navamber|december|dec|disambar|disamber|" +
  "जनवरी|फ़रवरी|फरवरी|मार्च|अप्रैल|अप्रेल|मई|जून|जुलाई|अगस्त|सितंबर|सितम्बर|अक्टूबर|अक्तूबर|नवंबर|नवम्बर|दिसंबर|दिसम्बर";

const STOP_EN = new Set(
  (
    "haan han ha ji jee madam sir maam mam sahab saheb sahib bhai bhaiya didi aunty uncle beta beti namaste namaskar " +
    "hello hi good morning evening afternoon please thank thanks ok okay achha accha acha theek thik arre are bas phir fir " +
    "aur toh to ki ka ke ne se ko mein me main mai mera meri mere mujhe mujhse maine hum humne hamara hamare aap aapne " +
    "aapka aapke aapki aapko tum woh wo vo voh yeh ye unhone usne unka unke unki uska uske uski inka inke iska iske is us " +
    "un in the a an i he she they we you my his her their our your it this that and or but of for from with at on by as so " +
    "then also mr mrs ms dr shri sri shree smt late swargiya adv advocate client accused buyer customer friend neighbour " +
    "neighbor relative dost padosi cheque check chek bank branch account khata notice memo court case number no rs rupees " +
    "rupaye lakh hazaar crore amount date tarikh tareekh business kapde kapda shop dukaan ghar makaan office phone mobile " +
    "bataiye baithiye aaiye aaye boliye suniye dekhiye kya kab kahan kaun kitna kitne kyun kaise nahi nahin na haanji " +
    "bilkul sahi galat sorry matlab actually basically just only bhi ek do teen pitaji pita father naam name pata address " +
    "punjab national state sbi pnb hdfc icici axis kotak union central indian overseas uco idbi yes indusind canara baroda " +
    "sind sindh india federal bandhan aryavart cjm acjm magistrate judicial chief funds insufficient payment stopped " +
    "lucknow usne unhone wahin wahi yahan vahan jab tab abhi ab tak ji haan good bye mister miss sahiba ma'am"
  ).split(/\s+/),
);
for (const m of MONTH_WORDS.split("|")) STOP_EN.add(m);

const STOP_HI = new Set(
  (
    "हाँ हां जी मैडम सर साहब भाई भैया नमस्ते नमस्कार बताइए बताइये बैठिए बैठिये आइए आइये ठीक है हैं था थे थी और तो फिर की का के ने " +
    "से को में पर मैं मेरा मेरी मेरे मुझे मुझसे मैंने हम हमने हमारा आप आपने आपका आपके आपकी वो वह ये यह उन्होंने उसने उनका उनके " +
    "उनकी उसका उसके उसकी इनका इनके श्री श्रीमती स्वर्गीय दोस्त पड़ोसी जानकार रिश्तेदार चेक बैंक शाखा खाता नोटिस मेमो अदालत केस " +
    "नंबर रुपये लाख हज़ार हजार करोड़ तारीख दिनांक नाम पिता पिताजी पता क्या कब कहाँ कहां कौन कितने नहीं एक दो तीन कल आज अभी " +
    "मैडमजी वकील साहबजी बस हुआ हुई गया गई दिया दिए लिया लिए उधार व्यापार दुकान मकान घर इलाज शादी अपने अपनी अपना"
  ).split(/\s+/).map((w) => w.normalize("NFC")),
);
for (const m of MONTH_WORDS.split("|")) if (DEV.test(m)) STOP_HI.add(m.normalize("NFC"));

const HONORIFIC = new Set(
  ["shri", "sri", "shree", "smt", "shrimati", "mr", "mrs", "ms", "dr", "late", "swargiya", "sh", "adv", "श्री", "श्रीमती", "स्वर्गीय", "स्व", "श्रीमान", "डॉ"].map((w) =>
    w.normalize("NFC"),
  ),
);

const PLACE_SUFFIX = /(nagar|ganj|pur|puram|bagh|abad|garh|colony|vihar|khand|road|marg|mohalla|sector|chowk|chauraha|bazar|bazaar|नगर|गंज|पुर|पुरम|बाग़?|बाद|गढ़|कॉलोनी|विहार|खंड|रोड|मार्ग|मोहल्ला|सेक्टर|चौक|बाज़ार|बाजार)$/i;

function isPlaceWord(w: string): boolean {
  return !!lookupPlace(w) || PLACE_SUFFIX.test(w.normalize("NFC"));
}

function isNameWord(w: string): boolean {
  if (/\d/.test(w)) return false;
  if (DEV.test(w)) {
    const n = w.normalize("NFC");
    if (STOP_HI.has(n) || HONORIFIC.has(n)) return false;
    if (isPlaceWord(n) && !nameKind(n)) return false;
    return [...n].length >= 2;
  }
  if (/^[A-Z]$/.test(w)) return true; // initial
  if (w.length < 2) return false;
  const lw = w.toLowerCase();
  if (STOP_EN.has(lw) || HONORIFIC.has(lw)) return false;
  if (isPlaceWord(w) && !nameKind(w)) return false;
  if (nameKind(w)) return true;
  return /^[A-Z][a-z'’]+$/.test(w);
}

interface Tok {
  w: string;
  s: number;
  e: number;
}

function wordsIn(text: string, from = 0, to = text.length): Tok[] {
  const out: Tok[] = [];
  const seg = text.slice(from, to);
  for (const m of seg.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}]+)?/gu)) {
    out.push({ w: m[0], s: from + m.index!, e: from + m.index! + m[0].length });
  }
  return out;
}

const CLAUSE_PUNCT = /[,;:!?।…()"“”\n]/;

function clauseEnd(text: string, pos: number): number {
  for (let i = pos; i < text.length; i++) {
    const c = text[i];
    if (CLAUSE_PUNCT.test(c)) return i;
    if (c === ".") {
      const prev = text.slice(0, i).split(/\s+/).pop()?.toLowerCase() ?? "";
      if (ABBREV.test(prev) || HONORIFIC.has(prev)) continue;
      return i;
    }
  }
  return text.length;
}

function clauseStart(text: string, pos: number): number {
  for (let i = pos - 1; i >= 0; i--) {
    const c = text[i];
    if (CLAUSE_PUNCT.test(c)) return i + 1;
    if (c === ".") {
      const prev = text.slice(0, i).split(/\s+/).pop()?.toLowerCase() ?? "";
      if (ABBREV.test(prev) || HONORIFIC.has(prev)) continue;
      return i + 1;
    }
  }
  return 0;
}

interface NameHit {
  toks: string[];
  start: number;
  end: number;
}

function readNameForward(text: string, pos: number, max = 4): NameHit | null {
  const toks = wordsIn(text, pos, clauseEnd(text, pos));
  let i = 0;
  while (i < toks.length && HONORIFIC.has(toks[i].w.toLowerCase().normalize("NFC"))) i++;
  const got: Tok[] = [];
  for (; i < toks.length && got.length < max; i++) {
    const t = toks[i];
    if (got.length && !/^[\s.]*$/.test(text.slice(got[got.length - 1].e, t.s))) break;
    if (!got.length && !/^[\s.]*$/.test(text.slice(i > 0 ? toks[i - 1].e : pos, t.s))) break;
    if (!isNameWord(t.w)) break;
    got.push(t);
  }
  return nameHit(got);
}

function readNameBackward(text: string, pos: number, max = 3): NameHit | null {
  const toks = wordsIn(text, clauseStart(text, pos), pos);
  const got: Tok[] = [];
  for (let i = toks.length - 1; i >= 0 && got.length < max; i--) {
    const t = toks[i];
    const gapTo = got.length ? got[0].s : pos;
    if (!/^[\s.]*$/.test(text.slice(t.e, gapTo))) break;
    if (!isNameWord(t.w)) break;
    got.unshift(t);
  }
  return nameHit(got);
}

function nameHit(got: Tok[]): NameHit | null {
  if (!got.length) return null;
  const toks = got.map((t) => t.w);
  // a lone initial or a lone unknown lowercase word is not a name
  if (toks.every((t) => t.length === 1)) return null;
  return { toks, start: got[0].s, end: got[got.length - 1].e };
}

interface Person {
  hi: string;
  roman: string;
  surnameKey: string;
  ev: Evidence;
  conf: "high" | "low";
}

function surnameKey(hi: string): string {
  const parts = hi.trim().split(/\s+/);
  return (parts[parts.length - 1] ?? "").normalize("NFC");
}

function personFrom(toks: string[]): { hi: string; roman: string } {
  const joined = toks.join(" ");
  if (DEV.test(joined)) return { hi: joined.normalize("NFC"), roman: toRoman(joined) };
  const roman = toks
    .map((t) => (t.length === 1 ? `${t.toUpperCase()}.` : t === t.toLowerCase() || t === t.toUpperCase() ? titleWord(t.toLowerCase()) : t))
    .join(" ");
  return { hi: toDevanagari(roman.replace(/\./g, ". ").replace(/\s+/g, " ").trim()).replace(/\s+\./g, "."), roman };
}

/* ------------------------------------------------------------ line model */

interface Line {
  i: number;
  at: string;
  speaker: string;
  role: Role;
  text: string;
  /** lowercased, ASCII digits; same length as text */
  low: string;
  /** low with spoken day numbers turned into digits; same length */
  dl: string;
  sents: Span[];
  question: boolean;
  english: boolean;
}

const ADV_LABEL = /\b(advocate|adv|lawyer|vakil|vakeel|counsel|attorney)\b|अधिवक्ता|वकील/i;
const CLIENT_LABEL = /\b(client|muvakkil|muakkil|complainant|parivadi)\b|मुवक्किल|क्लाइंट|परिवादी/i;
const GENERIC_SPEAKER = /^(?:speaker|spk|s|participant|guest|unknown|user|person|mic|me|you|host|caller|interviewer|advocate|adv|client|lawyer|vakil|muvakkil|अधिवक्ता|वकील|मुवक्किल|क्लाइंट)(?![\p{L}\p{M}])|\d/iu;

const HI_FUNCTION = new Set(
  "hai hain tha thi the ka ki ke ne ko se mein aur nahi nahin kya kab diya liya liye gaya gayi hua ho bhi toh ji haan unka uska mera mujhe aap aapke wahi wahin kiya karo raha rahe rehta rehte wala wale usne unhone maine humne hum kahan pitaji naam bataiye".split(" "),
);
HI_FUNCTION.delete("the");
const EN_FUNCTION = new Set(
  "the is was and of to an in on i he she they we you my his her it this that for with did have has will would what when where please sure think got sent issued deposited bounced served".split(" "),
);

function langScore(text: string): { hi: number; en: number } {
  let hi = 0;
  let en = 0;
  for (const m of text.matchAll(/[\p{L}\p{M}]+/gu)) {
    const w = m[0];
    if (DEV.test(w)) hi++;
    else {
      const lw = w.toLowerCase();
      if (HI_FUNCTION.has(lw)) hi++;
      else if (EN_FUNCTION.has(lw)) en++;
    }
  }
  return { hi, en };
}

/** length-preserving: "10th of October" → "10      October", "paanch October" → "5      October" */
function prepDates(low: string): string {
  let t = low.replace(/(\d{1,2})(st|nd|rd|th)(?![\p{L}])/gu, (_, d: string, suf: string) => d + " ".repeat(suf.length));
  t = t.replace(new RegExp(`(\\d{1,2}\\s+)of(\\s+)(?=(?:${MONTH_WORDS})(?![\\p{L}\\p{M}]))`, "gu"), (_, a: string, b: string) => `${a}  ${b}`);
  const monthAfter = new RegExp(`^\\s*(?:ko\\s+|को\\s+)?(?:${MONTH_WORDS})(?![\\p{L}\\p{M}])`.normalize("NFC"), "u");
  const tarikhAfter = /^\s*(?:tarikh|tareekh|tarik|तारीख)/u;
  const koAfter = /^\s+(?:ko|को)(?![\p{L}\p{M}])/u;
  const src = t;
  return src.replace(/[\p{L}\p{M}]+/gu, (w: string, off: number) => {
    const n = parseSmallNumber(w);
    if (!n || n < 1 || n > 31) return w;
    const rest = src.slice(off + w.length, off + w.length + 24);
    const ok = monthAfter.test(rest) || tarikhAfter.test(rest) || (koAfter.test(rest) && n >= 3);
    if (!ok || String(n).length > w.length) return w;
    return String(n).padEnd(w.length, " ");
  });
}

function prepare(lines: TranscriptLine[]): Line[] {
  const speakers = [...new Set(lines.map((l) => l.speaker))];
  const roles = new Map<string, Role>();
  for (const s of speakers) {
    if (ADV_LABEL.test(s)) roles.set(s, "advocate");
    else if (CLIENT_LABEL.test(s)) roles.set(s, "client");
  }
  const open = speakers.filter((s) => !roles.has(s));
  if (open.length && speakers.length > 1 && ![...roles.values()].includes("advocate")) {
    const stat = open.map((s) => {
      const mine = lines.filter((l) => l.speaker === s);
      const q = mine.filter((l) => /\?\s*$/.test(l.text.trim()) || /\?/.test(l.text)).length;
      return { s, ratio: q / Math.max(1, mine.length) };
    });
    stat.sort((a, b) => b.ratio - a.ratio);
    if (stat[0].ratio >= 0.2 && (stat.length === 1 || stat[0].ratio > stat[1].ratio)) roles.set(stat[0].s, "advocate");
  }
  for (const s of speakers) if (!roles.has(s)) roles.set(s, "client");

  return lines.map((l, i) => {
    const text = (l.text ?? "").normalize("NFC");
    const low = lowerSame(devanagariToAsciiDigits(text));
    const sc = langScore(text);
    return {
      i,
      at: l.at,
      speaker: l.speaker,
      role: roles.get(l.speaker) ?? "client",
      text,
      low,
      dl: prepDates(low),
      sents: sentenceSpans(text),
      question: /\?/.test(text),
      english: sc.en > sc.hi && !DEV.test(text),
    };
  });
}

/* --------------------------------------------------------------- evidence */

const HEDGE = rx(
  "shayad|shaayad|shaayed|pakka nahi|pakka nahin|pakka yaad nahi|yaad nahi|yaad nahin|pata nahi|sure nahi|lagbhag|takreeban|" +
    "taqreeban|karib|kareeb|andaazan|andazan|maybe|perhaps|probably|i think|i guess|not sure|not certain|don't remember|" +
    "do not remember|approximately|roughly|around|शायद|पक्का नहीं|याद नहीं|लगभग|करीब|क़रीब|अंदाज़न|पता नहीं",
  "u",
);

function sentIndex(line: Line, pos: number): number {
  const i = line.sents.findIndex((s) => pos >= s.start && pos < s.end);
  if (i >= 0) return i;
  let best = 0;
  line.sents.forEach((s, j) => {
    if (s.start <= pos) best = j;
  });
  return best;
}

/** is the value at sentence si hedged, and which short neighbouring sentences carry the hedge */
function hedgeAround(line: Line, si: number): { low: boolean; extra: number[] } {
  const s = line.sents[si];
  if (!s) return { low: false, extra: [] };
  const hedged = (i: number, maxWords: number) => {
    const x = line.sents[i];
    return !!x && wordsIn(line.text, x.start, x.end).length <= maxWords && HEDGE.test(line.low.slice(x.start, x.end));
  };
  const extra = [si - 1, si + 1].filter((i) => hedged(i, i < si ? 3 : 6));
  return { low: HEDGE.test(line.low.slice(s.start, s.end)) || extra.length > 0, extra };
}

function snapLeft(text: string, i: number): number {
  while (i > 0 && /\S/.test(text[i - 1])) i--;
  return i;
}
function snapRight(text: string, i: number): number {
  while (i < text.length && /\S/.test(text[i])) i++;
  return i;
}

/** shortest useful excerpt of the line around [s, e) */
function quote(line: Line, s: number, e: number): { quote: string; low: boolean } {
  const si = sentIndex(line, s);
  const ei = Math.max(si, sentIndex(line, Math.max(s, e - 1)));
  const sent = { start: line.sents[si]?.start ?? 0, end: line.sents[ei]?.end ?? line.text.length };
  const chunks = chunkSpans(line.text, sent.start, sent.end);
  const sel = chunks.filter((c) => c.end > s && c.start < e);
  let qs = sel.length ? sel[0].start : sent.start;
  let qe = sel.length ? sel[sel.length - 1].end : sent.end;
  if (qe - qs < 12) {
    const after = chunks.find((c) => c.start >= qe);
    const before = [...chunks].reverse().find((c) => c.end <= qs);
    if (after) qe = after.end;
    else if (before) qs = before.start;
  }
  let pre = "";
  let post = "";
  if (qe - qs > 80) {
    const ns = Math.max(qs, snapLeft(line.text, Math.max(qs, s - 28)));
    const ne = Math.min(qe, snapRight(line.text, Math.min(qe, e + 28)));
    if (ns > qs) pre = "…";
    if (ne < qe) post = "…";
    qs = ns;
    qe = ne;
  }
  let q = pre + line.text.slice(qs, qe).trim().replace(/^[,;:–—…\s]+|[,;:–—\s]+$/g, "").replace(/^(?:aur|और|and)\s+/iu, "") + post;
  const h = hedgeAround(line, si);
  for (const i of h.extra) {
    const extra = line.text.slice(line.sents[i].start, line.sents[i].end).trim();
    q = i > si ? `${q} ${extra}` : `${extra} ${q}`;
  }
  return { quote: q.replace(/\s+/g, " ").trim(), low: h.low };
}

/* ------------------------------------------------------------- fact book */

interface Src {
  role: Role;
  question: boolean;
  line: number;
}

class Book {
  facts: Partial<Facts> = {};
  src: Partial<Record<FieldKey, Src>> = {};

  set(field: FieldKey, value: string, ev: Evidence, conf: "high" | "low", src: Src): boolean {
    const cur = this.facts[field];
    if (!cur || cur.value === null) {
      this.facts[field] = { value, evidence: ev, confidence: conf };
      this.src[field] = src;
      return true;
    }
    if (cur.value === value) {
      if (conf === "high" && cur.confidence === "low" && !(src.role === "advocate" && src.question)) cur.confidence = "high";
      return false;
    }
    const cs = this.src[field];
    if (src.role === "advocate" && src.question && cs?.role === "client") return false;
    const next: Fact = { value, evidence: ev, confidence: conf, prev: cur.value };
    this.facts[field] = next;
    this.src[field] = src;
    return true;
  }

  get(field: FieldKey): string | null {
    return this.facts[field]?.value ?? null;
  }
}

interface Ctx {
  line: Line;
  book: Book;
  asOf: ISODate;
  topic: Topic | null;
  people: { complainant: Person | null; accused: Person | null };
  src: Src;
}

function put(ctx: Ctx, field: FieldKey, value: string, s: number, e: number, forceLow = false): boolean {
  const q = quote(ctx.line, s, e);
  const conf: "high" | "low" = forceLow || q.low || (ctx.src.role === "advocate" && ctx.src.question) ? "low" : "high";
  return ctx.book.set(field, value, { quote: q.quote, at: ctx.line.at }, conf, ctx.src);
}

/* ------------------------------------------------------------------ topic */

interface Topic {
  party: Party | null;
  father: boolean;
  address: boolean;
  name: boolean;
  amount: boolean;
  chequeNo: boolean;
  dateField: FieldKey | null;
}

const P_COMPLAINANT = rx("aap|aapke|aapka|aapki|aapne|aapko|your|you|tum|tumhara|tumhare|आप|आपके|आपका|आपकी|आपने|आपको");
const P_ACCUSED = rx(
  "unke|unka|unki|uske|uska|uski|inke|inka|unhone|usne|unko|usko|his|her|their|him|them|he|she|they|उनके|उनका|उनकी|उसके|उसका|उसकी|उन्होंने|उसने|उनको|उसको",
);
const P_FIRST = rx("mere|mera|meri|my|hamare|hamara|humare|मेरे|मेरा|मेरी|हमारे|हमारा");

function partyMarkers(ctx: Pick<Ctx, "people">, low: string): { party: Party; pos: number }[] {
  const out: { party: Party; pos: number }[] = [];
  for (const m of low.matchAll(P_COMPLAINANT)) out.push({ party: "complainant", pos: m.index! });
  for (const m of low.matchAll(P_ACCUSED)) out.push({ party: "accused", pos: m.index! });
  for (const p of ["complainant", "accused"] as Party[]) {
    const person = ctx.people[p];
    if (!person) continue;
    for (const variant of nameVariants(person)) {
      const re = rx(escapeRe(variant.toLowerCase()));
      for (const m of low.matchAll(re)) out.push({ party: p, pos: m.index! });
    }
  }
  return out.sort((a, b) => a.pos - b.pos);
}

function nameVariants(p: Person): string[] {
  const out = new Set<string>();
  const hiParts = p.hi.split(/\s+/);
  const roParts = p.roman.replace(/\./g, "").split(/\s+/);
  out.add(hiParts[hiParts.length - 1]);
  out.add(roParts[roParts.length - 1]);
  if (hiParts.length > 1) out.add(hiParts[0]);
  if (roParts.length > 1) out.add(roParts[0]);
  return [...out].filter((v) => v.length >= 2);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const T_FATHER = rx("pitaji|pitaaji|pita|father|walid|waalid|baap|papa|पिता|पिताजी|पापा|s/o");
const T_ADDRESS = /(kaha+n\s+re?h|re?hte\s+kaha+n|rahte|rehte|pata|address|reside|live|ghar\s+kaha+n|kaha+n\s+ke|कहाँ\s+रहते|कहां\s+रहते|पता|निवास|रहते)/u;
const T_NAME = rx("naam|name|नाम");

function topicOf(ctx: Pick<Ctx, "people">, line: Line): Topic {
  const low = line.low;
  const markers = partyMarkers(ctx, low);
  const anchor = [T_FATHER, T_ADDRESS, T_NAME]
    .map((re) => {
      const r = new RegExp(re.source, re.flags.replace("g", ""));
      const m = low.match(r);
      return m ? m.index! : -1;
    })
    .filter((i) => i >= 0);
  const at = anchor.length ? Math.min(...anchor) : low.length;
  const before = markers.filter((m) => m.pos <= at);
  const party = before.length ? before[before.length - 1].party : markers[0]?.party ?? null;
  const father = new RegExp(T_FATHER.source, "u").test(low);
  let dateField: FieldKey | null = null;
  if (/notice|नोटिस/.test(low)) {
    dateField = /(serve|tameel|tamil|mila|mil gaya|receive|deliver|pahunch|तामील|मिला|पहुँच|पहुंच)/.test(low) ? "noticeServedDate" : "noticeSentDate";
  } else if (/memo|मेमो/.test(low) && /(mila|receive|got|prapt|मिला|प्राप्त)/.test(low)) dateField = "memoReceivedDate";
  else if (/(bounce|return|wapas|vapas|dishonou?r|memo|बाउंस|वापस|मेमो)/.test(low)) dateField = "memoDate";
  else if (/(lagaya|jama|deposit|present|लगाया|जमा|प्रस्तुत)/.test(low)) dateField = "presentedDate";
  else if (/(cheque|chek|चेक)/.test(low) && /(date|tarikh|tareekh|kis din|dated|kab ka|तारीख|दिनांक)/.test(low)) dateField = "chequeDate";
  return {
    party,
    father,
    address: T_ADDRESS.test(low),
    name: !father && new RegExp(T_NAME.source, "u").test(low),
    amount: /(kitne|kitna|kitni|amount|rakam|raqam|how much|कितने|कितना|राशि|रकम)/.test(low),
    chequeNo: /(cheque|chek|चेक)/.test(low) && /(number|no\.?|नंबर|संख्या)/.test(low),
    dateField,
  };
}

/** back-to-back questions with no answer in between are one question */
function mergeTopics(a: Topic, b: Topic): Topic {
  return {
    party: b.party ?? a.party,
    father: a.father || b.father,
    address: a.address || b.address,
    name: (a.name || b.name) && !(a.father || b.father),
    amount: a.amount || b.amount,
    chequeNo: a.chequeNo || b.chequeNo,
    dateField: b.dateField ?? a.dateField,
  };
}

/* ---------------------------------------------------------------- parties */

const LOAN_CONTEXT = rx(
  "udhaa?r|loan|karz|karza|qarz|qarza|paise|paisa|rupa?ye|rupaiye|rupees?|lakh|lac|hazaa?r|liya|liye|li|cheque|chek|diya|diye|" +
    "maal|supply|goods|money|amount|owed|borrowed|lent|उधार|कर्ज़|कर्ज|क़र्ज़|पैसे|रुपये|रुपए|लाख|हज़ार|हजार|लिया|लिए|ली|चेक|दिया|दिए|माल",
);
const NE = rx("ne|ने");
const EN_DEBTOR_VERB = rx("owed|owes|owe|took|borrowed|borrows|issued|gave|handed|signed");
const ROLE_NOUN = rx(
  "accused|aaropi|aropi|opposite party|buyer|customer|debtor|borrower|dealer|distributor|friend|neighbour|neighbor|relative|dost|" +
    "padosi|rishtedar|jaankar|jankar|partner|आरोपी|अभियुक्त|पड़ोसी|दोस्त|रिश्तेदार|जानकार",
);
const AGAINST = rx("against");
const KHILAF = rx("ke khilaa?f|के खिलाफ़?|के ख़िलाफ़");
const SELF_INTRO = rx("mera naam|mera nam|meraa naam|my name is|my name's|मेरा नाम");
const SELF_I = rx("i am|i'm|this is|main|mai|मैं");
const GREET_AFTER = rx("ji|jee|sahab|saheb|sahib|जी|साहब");
const GREET_BEFORE = rx("mr|mrs|ms|shri|sri");

function looksPersonal(label: string): boolean {
  return !GENERIC_SPEAKER.test(label.trim()) && /[\p{L}]{2,}/u.test(label) && (/^[A-Z]/.test(label.trim()) || DEV.test(label));
}

function mkPerson(line: Line, hit: NameHit, conf: "high" | "low" = "high"): Person {
  const { hi, roman } = personFrom(hit.toks);
  const q = quote(line, hit.start, hit.end);
  return { hi, roman, surnameKey: surnameKey(hi), ev: { quote: q.quote, at: line.at }, conf: q.low ? "low" : conf };
}

function findAccused(lines: Line[]): Person | null {
  const order = [...lines.filter((l) => l.role === "client"), ...lines.filter((l) => l.role === "advocate")];
  for (const line of order) {
    const { text, low } = line;
    for (const sp of line.sents) {
      const sLow = low.slice(sp.start, sp.end);
      // "Suresh Verma ne … udhaar liye"
      for (const m of sLow.matchAll(NE)) {
        const pos = sp.start + m.index!;
        const rest = low.slice(pos, sp.end);
        if (!new RegExp(LOAN_CONTEXT.source, "u").test(rest)) continue;
        const hit = readNameBackward(text, pos);
        if (hit) return mkPerson(line, { ...hit, end: Math.min(sp.end, pos + m[0].length) });
      }
      // "Deepak Khanna owed me", "Deepak Khanna issued a cheque"
      for (const m of sLow.matchAll(EN_DEBTOR_VERB)) {
        let pos = sp.start + m.index!;
        const aux = text.slice(sp.start, pos).match(/\s(had|has|have)\s+$/i);
        if (aux) pos -= aux[0].length - 1;
        const hit = readNameBackward(text, pos);
        if (hit && hit.toks.some((t) => /^[A-Z]/.test(t) || DEV.test(t))) return mkPerson(line, hit);
      }
      // "my buyer Deepak Khanna", "accused ka naam …"
      for (const m of sLow.matchAll(ROLE_NOUN)) {
        let pos = sp.start + m.index! + m[0].length;
        const link = low.slice(pos).match(/^\s*(?:is|was|named|called|ka naam|का नाम|,|:|-)?\s*(?:hai|है)?\s*/u);
        if (link) pos += link[0].length;
        const hit = readNameForward(text, pos);
        if (hit) return mkPerson(line, hit);
      }
      for (const m of sLow.matchAll(AGAINST)) {
        const hit = readNameForward(text, sp.start + m.index! + m[0].length);
        if (hit) return mkPerson(line, hit);
      }
      for (const m of sLow.matchAll(KHILAF)) {
        const hit = readNameBackward(text, sp.start + m.index!);
        if (hit) return mkPerson(line, hit);
      }
      // "lent 2 lakh to Deepak", "maine Verma ji ko paise diye"
      if (/(lent|loaned|advanced|supplied|sold|gave)/.test(sLow)) {
        for (const m of sLow.matchAll(rx("to"))) {
          const hit = readNameForward(text, sp.start + m.index! + m[0].length);
          if (hit && hit.toks.some((t) => /^[A-Z]/.test(t))) return mkPerson(line, hit);
        }
      }
      if (new RegExp(LOAN_CONTEXT.source, "u").test(sLow) && /(diya|diye|di|दिया|दिए|दी)/.test(sLow)) {
        for (const m of sLow.matchAll(rx("ko|को"))) {
          let pos = sp.start + m.index!;
          const ji = text.slice(sp.start, pos).match(/\s(?:ji|जी)\s*$/u);
          if (ji) pos -= ji[0].length;
          const hit = readNameBackward(text, pos);
          if (hit && hit.toks.some((t) => /^[A-Z]/.test(t) || DEV.test(t) || nameKind(t))) return mkPerson(line, hit);
        }
      }
    }
  }
  return null;
}

function sameSurname(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  return a.normalize("NFC") === b.normalize("NFC");
}

function hintName(opts: ExtractOpts): string | null {
  const raw = opts.clientName?.trim() || opts.meetingTitle?.split(/[·|•—–:(\[]|\s-\s/)[0]?.trim() || "";
  const words = raw
    .replace(/\b(meeting|call|cheque|check|bounce|case|client|consultation|first|second|followup|follow-up|matter|re)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!words || words.split(" ").length > 4 || /\d/.test(words)) return null;
  return words;
}

function findComplainant(lines: Line[], accused: Person | null, opts: ExtractOpts): Person | null {
  // the client may share the accused's surname (family disputes), but a greeting by surname alone cannot tell them apart
  const notAccused = (p: Person) => !accused || p.hi !== accused.hi;
  const notAccusedSurname = (p: Person) => notAccused(p) && !(accused && sameSurname(p.surnameKey, accused.surnameKey));
  let found: Person | null = null;

  // the client's own speaker label, when it is a real name
  const clientLabels = [...new Set(lines.filter((l) => l.role === "client").map((l) => l.speaker))].filter(looksPersonal);
  if (clientLabels.length === 1) {
    const label = clientLabels[0];
    const first = lines.find((l) => l.speaker === label)!;
    const toks = label.split(/\s+/).filter((t) => !HONORIFIC.has(t.toLowerCase().replace(/\.$/, "")));
    const { hi, roman } = personFrom(toks);
    const cand: Person = { hi, roman, surnameKey: surnameKey(hi), ev: { quote: label, at: first.at }, conf: "high" };
    if (notAccused(cand)) found = cand;
  }

  // "mera naam X hai", "I am X"
  if (!found) {
    outer: for (const line of lines.filter((l) => l.role === "client")) {
      for (const m of line.low.matchAll(SELF_INTRO)) {
        const hit = readNameForward(line.text, m.index! + m[0].length);
        if (hit) {
          const p = mkPerson(line, hit);
          if (notAccused(p)) {
            found = p;
            break outer;
          }
        }
      }
      for (const m of line.low.matchAll(SELF_I)) {
        const hit = readNameForward(line.text, m.index! + m[0].length);
        if (!hit) continue;
        const after = line.low.slice(hit.end, hit.end + 12);
        if (!/^\s*(?:hoon|hun|hu|हूँ|हूं|here|[.,!]|$)/u.test(after)) continue;
        if (!hit.toks.some((t) => nameKind(t) || /^[A-Z]/.test(t) || DEV.test(t))) continue;
        const p = mkPerson(line, hit);
        if (notAccused(p)) {
          found = p;
          break outer;
        }
      }
    }
  }

  // the advocate's greeting: "Haan Gupta ji", "Good morning Mr. Arora"
  if (!found) {
    const noAdvocate = !lines.some((l) => l.role === "advocate");
    const order = noAdvocate ? lines : [...lines.filter((l) => l.role === "advocate"), ...lines.filter((l) => l.role === "client" && l.question)];
    outer: for (const line of order) {
      const hits: { pos: number; hit: NameHit }[] = [];
      for (const m of line.low.matchAll(GREET_AFTER)) {
        const hit = readNameBackward(line.text, m.index!);
        if (hit) hits.push({ pos: m.index!, hit: { ...hit, end: m.index! + m[0].length } });
      }
      for (const m of line.low.matchAll(GREET_BEFORE)) {
        const hit = readNameForward(line.text, m.index! + m[0].length);
        if (hit) hits.push({ pos: m.index!, hit: { ...hit, start: m.index! } });
      }
      hits.sort((a, b) => a.pos - b.pos);
      for (const { hit } of hits) {
        const p = mkPerson(line, hit);
        if (notAccusedSurname(p)) {
          found = p;
          break outer;
        }
      }
    }
  }

  // complete a surname-only name from the meeting title
  const hint = hintName(opts);
  if (hint) {
    const h = personFrom(hint.split(/\s+/));
    if (!found) {
      return { hi: h.hi, roman: h.roman, surnameKey: surnameKey(h.hi), ev: { quote: opts.meetingTitle ?? hint }, conf: "high" };
    }
    const fParts = found.hi.split(/\s+/);
    if (fParts.length === 1 && sameSurname(found.surnameKey, surnameKey(h.hi))) {
      return { ...found, hi: h.hi, roman: h.roman, conf: "high" };
    }
  }
  if (found && found.hi.split(/\s+/).length === 1) found.conf = "low";
  return found;
}

/* ------------------------------------------------------------ name facts */

const FATHER_ANCHOR = rx(
  "(?:pitaji|pitaaji|pita ji|pita|papa|father|walid|waalid|baap|पिताजी|पिता जी|पिता|पापा)(?:'s)?\\s*(?:ka|ki|का|की)?\\s*(?:poora\\s+|pura\\s+|full\\s+)?(?:naam|nam|name|नाम)(?:\\s*(?:hai|is|tha|was|है|था))?" +
    "|(?:father|pitaji|pita ji)\\s+(?:is|was|hain|hai|the|थे|हैं|है)" +
    "|s/o|d/o|son of|daughter of|putra|सुपुत्र|पुत्र|पुत्री",
);
const CHILD_OF = rx("ke|की|के");

function partyForName(ctx: Ctx, hiName: string, low: string, anchorPos: number): Party | null {
  const before = low.slice(Math.max(0, anchorPos - 30), anchorPos);
  if (new RegExp(P_FIRST.source, "u").test(before)) return "complainant";
  if (new RegExp(P_COMPLAINANT.source, "u").test(before)) return "complainant";
  if (new RegExp(P_ACCUSED.source, "u").test(before)) return "accused";
  const markers = partyMarkers(ctx, before);
  if (markers.length) return markers[markers.length - 1].party;
  const sk = surnameKey(hiName);
  const c = ctx.people.complainant;
  const a = ctx.people.accused;
  if (a && sameSurname(sk, a.surnameKey) && !(c && sameSurname(sk, c.surnameKey))) return "accused";
  if (c && sameSurname(sk, c.surnameKey) && !(a && sameSurname(sk, a.surnameKey))) return "complainant";
  return ctx.topic?.party ?? null;
}

function extractFathers(ctx: Ctx): Set<number> {
  const used = new Set<number>();
  const { text, low } = ctx.line;
  for (const m of low.matchAll(FATHER_ANCHOR)) {
    const hit = readNameForward(text, m.index! + m[0].length);
    if (!hit) continue;
    const { hi } = personFrom(hit.toks);
    let party = partyForName(ctx, hi, low, m.index!);
    if (/^(s\/o|d\/o|son of|daughter of|putra|सुपुत्र|पुत्र|पुत्री)$/u.test(m[0])) {
      const child = readNameBackward(text, m.index!);
      if (child) {
        const ch = personFrom(child.toks);
        const a = ctx.people.accused;
        const c = ctx.people.complainant;
        if (a && sameSurname(surnameKey(ch.hi), a.surnameKey)) party = "accused";
        else if (c && sameSurname(surnameKey(ch.hi), c.surnameKey)) party = "complainant";
      }
    }
    if (!party) continue;
    put(ctx, party === "accused" ? "accusedFather" : "complainantFather", hi, m.index!, hit.end);
    used.add(sentIndex(ctx.line, m.index!));
  }
  // "Ram Prasad Verma ke bete Suresh"
  for (const m of low.matchAll(new RegExp(`${CHILD_OF.source}\\s+(?:bete|beta|beti|putra|son|बेटे|बेटा|बेटी|पुत्र)`, "gu"))) {
    const father = readNameBackward(text, m.index!);
    if (!father) continue;
    const { hi } = personFrom(father.toks);
    const child = readNameForward(text, m.index! + m[0].length);
    let party: Party | null = null;
    if (child) {
      const ch = personFrom(child.toks);
      if (ctx.people.accused && sameSurname(surnameKey(ch.hi), ctx.people.accused.surnameKey)) party = "accused";
      else if (ctx.people.complainant && sameSurname(surnameKey(ch.hi), ctx.people.complainant.surnameKey)) party = "complainant";
    }
    party ??= partyForName(ctx, hi, low, father.start);
    if (!party) continue;
    put(ctx, party === "accused" ? "accusedFather" : "complainantFather", hi, father.start, m.index! + m[0].length);
    used.add(sentIndex(ctx.line, father.start));
  }
  return used;
}

/* -------------------------------------------------------------- addresses */

const PLACE_STOP = new Set(
  (
    "mein me main mai hum ham i we he she they woh wo vo voh unka uska his their my mera hamara ji jee rehta rehti rehte rahta rahti " +
    "rahte hoon hun hu hai hain the at in near paas of ka ki ke se ko wala wali wale tha thi live lives stay stays reside resides also " +
    "bhi aur and is was address pata ghar makaan house resident r o verma gupta madam sir haan " +
    "मैं में हम वो वह उनका उसका मेरा हमारा जी रहता रहती रहते हूँ हूं है हैं का की के से को पास और भी पता घर मकान निवासी"
  ).split(/\s+/).map((w) => w.normalize("NFC")),
);

function isPlaceToken(w: string, ctx: Ctx): boolean {
  const n = w.normalize("NFC");
  const lw = n.toLowerCase();
  if (PLACE_STOP.has(lw)) return false;
  if (/^\d+[a-z]?$/i.test(n)) return true;
  if (isPlaceWord(n)) return true;
  for (const p of [ctx.people.complainant, ctx.people.accused]) {
    if (p && nameVariants(p).some((v) => v.toLowerCase() === lw)) return false;
  }
  if (DEV.test(n)) return !STOP_HI.has(n);
  if (STOP_EN.has(lw)) return false;
  return /^[A-Z]/.test(n);
}

function placeParts(raw: string): string[] {
  return raw
    .split(/\s*,\s*/)
    .map((p) => p.replace(/^(?:in|at|near|the)\s+/i, "").trim())
    .filter(Boolean);
}

function placeHi(parts: string[], cityHint: string | null): string {
  const out = parts.map((p) => (DEV.test(p) ? p.normalize("NFC") : toDevanagari(p.replace(/\s+/g, " "))));
  const hasCity = parts.some((p) => lookupPlace(p)?.isCity);
  if (!hasCity) {
    const city = cityHint ?? lookupPlace(parts[parts.length - 1] ?? "")?.cityHi ?? null;
    if (city && !out.includes(city)) out.push(city);
  }
  return out.join(", ");
}

/** "Gomti Nagar", "चौक, लखनऊ" read backwards from pos (commas allowed) */
function readPlaceBackward(ctx: Ctx, pos: number, max = 5): { parts: string[]; start: number } | null {
  const { text } = ctx.line;
  const sentStart = ctx.line.sents[sentIndex(ctx.line, Math.max(0, pos - 1))]?.start ?? 0;
  const toks = wordsIn(text, sentStart, pos);
  const got: Tok[] = [];
  for (let i = toks.length - 1; i >= 0 && got.length < max; i--) {
    const t = toks[i];
    const gap = text.slice(t.e, got.length ? got[0].s : pos);
    if (!/^[\s,./-]*$/.test(gap)) break;
    if (!isPlaceToken(t.w, ctx)) {
      const prev = toks[i - 1];
      const two = prev && /^\s+$/.test(text.slice(prev.e, t.s)) ? lookupPlace(`${prev.w} ${t.w}`) : null;
      if (!two) break;
      got.unshift(prev, t);
      i--;
      continue;
    }
    got.unshift(t);
  }
  if (!got.length) return null;
  return { parts: placeParts(text.slice(got[0].s, got[got.length - 1].e)), start: got[0].s };
}

function readPlaceForward(ctx: Ctx, pos: number, max = 7): { parts: string[]; end: number } | null {
  const { text } = ctx.line;
  const si = sentIndex(ctx.line, pos);
  const sentEnd = ctx.line.sents[si]?.end ?? text.length;
  const toks = wordsIn(text, pos, sentEnd);
  const got: Tok[] = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (got.length >= max) break;
    const gap = text.slice(got.length ? got[got.length - 1].e : pos, t.s);
    if (!/^[\s,./-]*$/.test(gap) || (!got.length && /,/.test(gap))) break;
    if (!isPlaceToken(t.w, ctx)) {
      // lowercase multi-word places: "gomti nagar"
      const two = toks[i + 1] && /^\s+$/.test(text.slice(t.e, toks[i + 1].s)) ? lookupPlace(`${t.w} ${toks[i + 1].w}`) : null;
      if (!two) break;
      got.push(t, toks[i + 1]);
      i++;
      continue;
    }
    got.push(t);
  }
  if (!got.length) return null;
  return { parts: placeParts(text.slice(got[0].s, got[got.length - 1].e)), end: got[got.length - 1].e };
}

function cityAfter(ctx: Ctx, pos: number): string | null {
  const si = sentIndex(ctx.line, pos);
  const end = ctx.line.sents[si]?.end ?? ctx.line.text.length;
  for (const t of wordsIn(ctx.line.text, pos, end)) {
    const p = lookupPlace(t.w);
    if (p?.isCity) return p.cityHi;
  }
  return null;
}

const HI_LIVE = rx("(?:mein|me|में|par|पर)\\s+(?:hi\\s+)?(?:rehta|rehti|rehte|rahta|rahti|rahte|रहता|रहती|रहते)(?:\\s+(?:hoon|hun|hu|hain|hai|he|हूँ|हूं|हैं|है))?");
const HI_LIVE_AFTER = rx("(?:rehte|rahte|rehta|rahta|रहते|रहता)\\s+(?:hain|hai|हैं|है)");
const EN_LIVE = rx("(?:i|we|he|she|they)\\s+(?:also\\s+)?(?:live|lives|stay|stays|reside|resides)\\s+(?:in|at)");
const RESIDENT = rx("resident of|r/o|निवासी");
const ADDRESS_IS = rx("(?:address|pata|पता)\\s+(?:is|hai|है|:)");

function extractAddresses(ctx: Ctx): Set<number> {
  const used = new Set<number>();
  const { low } = ctx.line;
  const set = (party: Party | null, parts: string[], s: number, e: number) => {
    if (!party || !parts.length) return;
    put(ctx, party === "accused" ? "accusedAddress" : "complainantAddress", placeHi(parts, cityAfter(ctx, e)), s, e);
    used.add(sentIndex(ctx.line, s));
  };
  for (const m of low.matchAll(HI_LIVE)) {
    const place = readPlaceBackward(ctx, m.index!);
    if (!place) continue;
    const clause = low.slice(clauseStartAll(ctx.line, place.start), place.start);
    const first = /(hoon|hun|hu|हूँ|हूं)$/u.test(m[0]) || /(?:^|\s)(main|mai|hum|ham|मैं|हम)\s*$/u.test(clause) || /(?:^|\s)(main|mai|मैं)\s/u.test(clause);
    set(first ? "complainant" : thirdParty(ctx, clause), place.parts, place.start, m.index! + m[0].length);
  }
  for (const m of low.matchAll(HI_LIVE_AFTER)) {
    const place = readPlaceForward(ctx, m.index! + m[0].length);
    if (!place) continue;
    const clause = low.slice(clauseStartAll(ctx.line, m.index!), m.index!);
    set(/(?:^|\s)(hum|ham|हम)\s/u.test(clause) ? "complainant" : thirdParty(ctx, clause), place.parts, m.index!, place.end);
  }
  for (const m of low.matchAll(EN_LIVE)) {
    const place = readPlaceForward(ctx, m.index! + m[0].length);
    if (!place) continue;
    set(/^(i|we)\s/.test(m[0]) ? "complainant" : "accused", place.parts, m.index!, place.end);
  }
  for (const re of [RESIDENT, ADDRESS_IS]) {
    for (const m of low.matchAll(re)) {
      const place = readPlaceForward(ctx, m.index! + m[0].length);
      if (!place) continue;
      const before = low.slice(Math.max(0, m.index! - 30), m.index!);
      const party = new RegExp(P_FIRST.source, "u").test(before)
        ? "complainant"
        : new RegExp(P_ACCUSED.source, "u").test(before)
          ? "accused"
          : partyMarkers(ctx, before).pop()?.party ?? ctx.topic?.party ?? null;
      set(party, place.parts, m.index!, place.end);
    }
  }
  return used;
}

function clauseStartAll(line: Line, pos: number): number {
  return line.sents[sentIndex(line, Math.max(0, pos - 1))]?.start ?? 0;
}

function thirdParty(ctx: Ctx, clause: string): Party | null {
  const marks = partyMarkers(ctx, clause);
  if (marks.length) return marks[marks.length - 1].party;
  if (new RegExp(P_ACCUSED.source, "u").test(clause) || /(woh|wo|vo|voh|वो|वह)\s/.test(clause)) return "accused";
  return ctx.topic?.party ?? "accused";
}

/* ------------------------------------------------------------ debt nature */

const DEBT_CONTEXT = rx(
  "ke liye|के लिए|for|owed|owe|dues|baaki|baki|bakaya|बकाया|बाकी|udhaa?r|loan|karz|karza|qarz|उधार|कर्ज़|कर्ज|liye|liya|लिए|लिया|diye|दिए",
  "u",
);

interface DebtRule {
  re: RegExp;
  value: (low: string) => string;
  also?: RegExp;
}

const DEBT_RULES: DebtRule[] = [
  {
    re: rx("maal|maal ki|supply|supplied|goods|saamaa?n|samaa?n|material|माल|सामान|आपूर्ति|सप्लाई"),
    value: () => "माल की आपूर्ति के बकाया भुगतान",
  },
  {
    re: rx("kapd[ae]|kapda|kapde|cloth|textiles?|garments?|sarees?|saris?|कपड़े|कपड़ा|कपडे|कपडा"),
    also: rx("business|vyapar|vyaapar|vyavsay|dhandh[ae]|dhandha|dukaa?n|shop|karobaa?r|trade|व्यापार|व्यवसाय|धंधे|धंधा|दुकान|कारोबार"),
    value: () => "अपने कपड़ा व्यवसाय की आवश्यकता",
  },
  {
    re: rx("business|vyapar|vyaapar|vyavsay|dhandh[ae]|dhandha|dukaa?n|shop|karobaa?r|trade|factory|व्यापार|व्यवसाय|धंधे|धंधा|दुकान|कारोबार"),
    value: () => "अपने व्यवसाय की आवश्यकता",
  },
  {
    re: rx("shaadi|shadi|vivah|vivaah|byah|byaah|marriage|wedding|शादी|विवाह|ब्याह"),
    value: (low) =>
      /(beti|bitiya|daughter|बेटी|पुत्री)/.test(low)
        ? "अपनी पुत्री के विवाह की आवश्यकता"
        : /(bete|beta|son|बेटे|बेटा|पुत्र)/.test(low)
          ? "अपने पुत्र के विवाह की आवश्यकता"
          : /(behen|bahan|behan|sister|बहन)/.test(low)
            ? "अपनी बहन के विवाह की आवश्यकता"
            : "पारिवारिक विवाह की आवश्यकता",
  },
  {
    re: rx(
      "(?:ghar|makaa?n|house|home|flat|मकान|घर)(?:\\s+(?:ki|ke|ka|की|के|का))?\\s+(?:marammat|repair|repairs|renovation|nirmaa?n|construction|banwane|banane|kharidne|kharid|purchase|liye|लिए|मरम्मत|निर्माण|बनवाने|ख़रीदने|खरीदने)" +
        "|(?:repair|construction|purchase|buying|renovation) of (?:his |her |their )?(?:house|home|flat)|for (?:his |her |their )?(?:house|home|flat)",
    ),
    value: (low) =>
      /(marammat|repair|renovation|मरम्मत)/.test(low)
        ? "मकान की मरम्मत"
        : /(nirmaa?n|construction|banwane|banane|निर्माण|बनवाने)/.test(low)
          ? "मकान निर्माण की आवश्यकता"
          : /(kharid|purchase|buying|ख़रीद|खरीद)/.test(low)
            ? "मकान ख़रीदने की आवश्यकता"
            : "मकान की आवश्यकता",
  },
  { re: rx("ilaa?j|treatment|hospital|operation|bimari|beemari|medical|इलाज|बीमारी|अस्पताल|ऑपरेशन"), value: () => "इलाज की आवश्यकता" },
  { re: rx("padhai|padhaai|education|school|college|fees|पढ़ाई|पढाई|फीस"), value: () => "बच्चों की पढ़ाई की आवश्यकता" },
];

function extractDebt(ctx: Ctx) {
  const { low } = ctx.line;
  for (const sp of ctx.line.sents) {
    const sLow = low.slice(sp.start, sp.end);
    if (!DEBT_CONTEXT.test(sLow)) continue;
    for (const rule of DEBT_RULES) {
      const m = sLow.match(new RegExp(rule.re.source, "u"));
      if (!m) continue;
      if (rule.also && !has(rule.also, sLow)) continue;
      let s = sp.start + m.index!;
      let e = s + m[0].length;
      const pre = low.slice(Math.max(sp.start, s - 16), s).match(/(?:apne|apni|apna|अपने|अपनी|अपना|for(?:\s+(?:his|her|their|the))?|his|her|(?:beti|bete|behen|bahan|बेटी|बेटे|बहन)\s+(?:ki|ke|की|के))\s+$/u);
      if (pre) s -= pre[0].length;
      if (rule.also) {
        const a = low.slice(e, Math.min(sp.end, e + 30)).match(new RegExp(rule.also.source, "u"));
        if (a) e += a.index! + a[0].length;
      }
      const tail =
        low.slice(e, Math.min(sp.end, e + 25)).match(/^\s*(?:\S+\s+){0,2}?(?:ke liye|के लिए)/u) ??
        low.slice(e, Math.min(sp.end, e + 25)).match(/^\s+(?:supplied|supply|ki supply|की आपूर्ति)(?![\p{L}\p{M}])/u);
      if (tail) e += tail[0].length;
      const value = rule.value(sLow);
      const q = ctx.line.text.slice(s, e).trim();
      const hedged = quote(ctx.line, s, e).low;
      ctx.book.set("debtNature", value, { quote: q, at: ctx.line.at }, hedged || (ctx.src.role === "advocate" && ctx.src.question) ? "low" : "high", ctx.src);
      return;
    }
  }
}

/* ----------------------------------------------------- amount, cheque no. */

const MONEY = rx(
  "₹|rs|inr|rupa?y[ea]?|rupaiye|rupees?|rupiya|lakh|lac|lakhs|laakh|hazaa?r|hajaa?r|thousand|crore|karod|karor|k|रुपये|रुपए|रुपया|लाख|हज़ार|हजार|करोड़",
  "u",
);
const CORRECTION = rx("nahi|nahin|nai|no|sorry|galat|matlab|i mean|actually|नहीं|नही|मतलब|गलत|ग़लत", "gu");
const CURRENCY_FIG = /(?:₹|\brs\.?|\binr)\s*([\d,]+(?:\.\d+)?)(?:\s*\/-)?|([\d,]{3,}(?:\.\d+)?)\s*(?:\/-\s*)?(?:rupaye|rupaiye|rupees|rupay|rupee|rs\b|₹|रुपये|रुपए)/gu;
/** a figure with digit-group commas (3,50,000 or 92,500) is money; cheque numbers never carry commas */
const INDIAN_FIG = /(?<![\d,])\d{1,3}(?:,\d{2,3})*,\d{3}(?![\d,])/g;

interface Found {
  value: string;
  start: number;
  end: number;
}

/** segments of [s, e) split at self-corrections ("teen lakh… nahi, saadhe teen lakh") */
function correctionSegments(low: string, s: number, e: number): Span[] {
  const cuts = [s];
  for (const m of low.slice(s, e).matchAll(CORRECTION)) cuts.push(s + m.index!);
  cuts.push(e);
  const out: Span[] = [];
  for (let i = 0; i < cuts.length - 1; i++) if (cuts[i + 1] > cuts[i]) out.push({ start: cuts[i], end: cuts[i + 1] });
  return out;
}

function mask(s: string, spans: Span[]): string {
  let out = s;
  for (const sp of spans) out = out.slice(0, sp.start) + " ".repeat(Math.max(0, sp.end - sp.start)) + out.slice(sp.end);
  return out;
}

function findAmounts(line: Line, masks: Span[], topicAmount: boolean): Found[] {
  const masked = mask(line.low, masks);
  const out: Found[] = [];
  for (const sp of line.sents) {
    const sLow = masked.slice(sp.start, sp.end);
    const bare = /^\s*[\d,]{3,}\s*[.!।]?\s*$/.test(sLow) && topicAmount;
    if (!MONEY.test(sLow) && !has(INDIAN_FIG, sLow) && !bare) continue;
    for (const seg of correctionSegments(masked, sp.start, sp.end)) {
      const t = masked.slice(seg.start, seg.end);
      let hit: Found | null = null;
      for (const m of t.matchAll(CURRENCY_FIG)) {
        const n = Number((m[1] ?? m[2]).replace(/,/g, ""));
        if (n >= 100) hit = { value: String(Math.round(n)), start: seg.start + m.index!, end: seg.start + m.index! + m[0].length };
        if (hit) break;
      }
      if (!hit) {
        const g = t.match(new RegExp(INDIAN_FIG.source));
        if (g) hit = { value: g[0].replace(/,/g, ""), start: seg.start + g.index!, end: seg.start + g.index! + g[0].length };
      }
      if (!hit && (MONEY.test(t) || bare)) {
        const n = parseSpokenAmount(t.replace(/…|\.{2,}/g, " "));
        if (n && n >= 100) {
          const mw = t.match(new RegExp(MONEY.source, "u"));
          const firstNum = t.search(/[\d]|\b(?:saa?dhe|sava|sawa|paune|dedh|dhai|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|bees|tees|chalis|pachaas|pachas|sau)\b|साढ़े|सवा|पौने|डेढ़|ढाई|एक|दो|तीन|चार|पाँच|पांच|छह|सात|आठ|नौ|दस|बीस|पचास/u);
          const s0 = firstNum >= 0 ? firstNum : mw ? mw.index! : 0;
          const e0 = mw ? Math.max(s0 + 1, mw.index! + mw[0].length) : t.length;
          hit = { value: String(n), start: seg.start + s0, end: seg.start + e0 };
        }
      }
      if (hit) out.push(hit);
    }
  }
  return out;
}

const DIGIT_WORDS: Record<string, string> = {
  zero: "0", shunya: "0", shoonya: "0", oh: "0", ek: "1", one: "1", do: "2", two: "2", teen: "3", three: "3", char: "4", chaar: "4",
  four: "4", paanch: "5", panch: "5", five: "5", chhe: "6", chhah: "6", che: "6", six: "6", saat: "7", seven: "7", aath: "8",
  eight: "8", nau: "9", nine: "9", "शून्य": "0", "एक": "1", "दो": "2", "तीन": "3", "चार": "4", "पाँच": "5", "पांच": "5",
  "छह": "6", "छः": "6", "सात": "7", "आठ": "8", "नौ": "9",
};

const NOT_CHEQUE = /(account|khata|khaata|a\/c|mobile|phone|contact|house|makaa?n|flat|plot|room|aadhaa?r|pan|pin|ifsc|खाता|मोबाइल|फ़ोन|फोन|मकान)\W*(?:[\p{L}\p{M}]+\W*){0,2}$/u;
const CHEQUE_CTX = rx("cheque|chek|check|chq|चेक");
const NUM_ANCHOR = rx("number|no|num|nambar|nmbr|नंबर|संख्या");

function findChequeNos(line: Line, masks: Span[], topicNo: boolean): Found[] {
  const masked = mask(line.low, masks);
  const out: Found[] = [];
  const add = (f: Found) => {
    if (!out.some((o) => o.start < f.end && f.start < o.end)) out.push(f);
  };
  const lineHasCheque = has(CHEQUE_CTX, line.low);
  for (const sp of line.sents) {
    const sLow = masked.slice(sp.start, sp.end);
    if (!lineHasCheque && !topicNo) continue;
    // "number 004517", "cheque no. 004517"
    for (const m of sLow.matchAll(NUM_ANCHOR)) {
      const at = sp.start + m.index! + m[0].length;
      const before = masked.slice(Math.max(sp.start, sp.start + m.index! - 24), sp.start + m.index!);
      if (NOT_CHEQUE.test(before)) continue;
      const tail = masked.slice(at, sp.end);
      const d = tail.match(/^\s*[.:#-]?\s*(?:hai|tha|is|was|है|था)?\s*(\d{4,8})(?!\d)/u);
      if (d) {
        const s = at + d.index! + d[0].length - d[1].length;
        add({ value: d[1], start: sp.start + m.index!, end: s + d[1].length });
        continue;
      }
      // spoken digit by digit: "zero zero four five one seven"
      const words = tail.match(/^[\s.:#-]*((?:[\p{L}\p{M}\d]+[\s,]*){4,12})/u);
      if (words) {
        let digits = "";
        let consumed = 0;
        for (const w of words[1].matchAll(/[\p{L}\p{M}\d]+/gu)) {
          const v = /^\d$/.test(w[0]) ? w[0] : DIGIT_WORDS[w[0]];
          if (v === undefined) break;
          digits += v;
          consumed = w.index! + w[0].length;
        }
        if (digits.length >= 4 && digits.length <= 8) add({ value: digits, start: sp.start + m.index!, end: at + (words[0].length - words[1].length) + consumed });
      }
    }
    // a bare six-digit number in a cheque sentence ("552031 nahi, 552013 hai")
    if (has(CHEQUE_CTX, sLow) || topicNo || lineHasCheque) {
      for (const m of sLow.matchAll(/(?<![\d,.])\d{6}(?![\d,])/g)) {
        const before = masked.slice(Math.max(sp.start, sp.start + m.index! - 24), sp.start + m.index!);
        if (NOT_CHEQUE.test(before)) continue;
        add({ value: m[0], start: sp.start + m.index!, end: sp.start + m.index! + 6 });
      }
    }
    if (topicNo && !out.length) {
      const bare = sLow.match(/^\s*(\d{4,8})\s*[.!।]?\s*$/);
      if (bare) add({ value: bare[1], start: sp.start, end: sp.end });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/* ------------------------------------------------------------------ dates */

type DateCueField = FieldKey | "receive";

const DATE_CUES: { field: DateCueField; re: RegExp }[] = [
  {
    field: "chequeDate",
    re: rx("ki date|ki tarikh|ki tareekh|ka cheque|ki cheque|wala cheque|wale cheque|dated|cheque date|date of (?:the )?cheque|cheque ki date|cheque ki tarikh|चेक की तारीख|की तारीख|का चेक|दिनांकित"),
  },
  { field: "noticeServedDate", re: rx("serve|served|tameel|tamil|tamiil|delivered|deliver|pahunch|pahuncha|पहुँचा|पहुंचा|पहुँच|पहुंच|तामील|सर्व") },
  {
    field: "noticeSentDate",
    re: rx("bheja|bheji|bheje|bhej diya|bhejwaya|sent|send|dispatched|dispatch|speed post|registered post|post kiya|भेजा|भेजी|भेजे|प्रेषित|notice|नोटिस"),
  },
  { field: "memoDate", re: rx("bounce|bounced|return|returned|wapas|vapas|waapas|dishonou?r|dishonou?red|memo|मेमो|वापस|बाउंस|लौट|लौटा|अनादरित") },
  { field: "presentedDate", re: rx("present|presented|lagaya|lagaaya|lagwaya|jama|deposit|deposited|clearing|daala|dala|प्रस्तुत|लगाया|जमा") },
  { field: "receive", re: rx("mila|mili|mile|milaa|received|receive|got|prapt|praapt|मिला|मिली|मिले|प्राप्त") },
];

const CHRONO: FieldKey[] = ["chequeDate", "presentedDate", "memoDate", "memoReceivedDate", "noticeSentDate", "noticeServedDate"];
const RECEIVE_RE = /(mila|mili|mil gaya|received|receive|got|prapt|मिला|मिली|प्राप्त)/u;
const SERVED_RE = /(serve|served|tameel|delivered|pahunch|receive|received|mila|mil gaya|तामील|प्राप्त|मिला|पहुँच|पहुंच)/u;
const CORRECTION_GAP = rx("nahi|nahin|nai|no|sorry|galat|matlab|i mean|actually|नहीं|नही|मतलब|गलत", "u");

interface Mention extends DateMention {
  field?: FieldKey | null;
  cue?: Span | null;
}

function nearestCue(line: Line, m: Mention, lo: number, hi: number): { field: DateCueField; span: Span } | null {
  const dl = line.dl;
  const afterTo = Math.min(hi, m.end + 45);
  const beforeFrom = Math.max(lo, m.start - 45);
  const wAfter = line.english ? 2 : 1;
  const wBefore = line.english ? 1 : 2;
  let best: { field: DateCueField; span: Span; d: number } | null = null;
  for (const cue of DATE_CUES) {
    for (const c of dl.slice(m.end, afterTo).matchAll(cue.re)) {
      const d = c.index! * wAfter;
      if (!best || d < best.d) best = { field: cue.field, span: { start: m.end + c.index!, end: m.end + c.index! + c[0].length }, d };
    }
    for (const c of dl.slice(beforeFrom, m.start).matchAll(cue.re)) {
      const d = (m.start - (beforeFrom + c.index! + c[0].length) + 0.5) * wBefore;
      if (!best || d < best.d) best = { field: cue.field, span: { start: beforeFrom + c.index!, end: beforeFrom + c.index! + c[0].length }, d };
    }
  }
  return best ? { field: best.field, span: best.span } : null;
}

function dateMentions(line: Line, sp: Span): Mention[] {
  const sDl = line.dl.slice(sp.start, sp.end);
  const ms: Mention[] = findDates(sDl).map((m) => ({ ...m, start: m.start + sp.start, end: m.end + sp.start }));
  // "15 tarikh… nahi 16": a bare day after a correction borrows the month of the one it corrects
  const extra: Mention[] = [];
  for (const m of ms) {
    const tail = line.dl.slice(m.end, sp.end);
    const c = tail.match(
      /^\s*(?:ko|tarikh|tareekh|tarik|को|तारीख)?\s*(?:…|\.{2,}|,|-|—)?\s*(?:nahi|nahin|nai|no|sorry|galat|matlab|i mean|नहीं|नही|मतलब|गलत)\s*[,.…]*\s*(\d{1,2})(?![\d:.,]*\d)(?!\s*(?:lakh|lac|hazaa?r|crore|हज़ार|हजार|लाख|बजे|baje))/u,
    );
    if (!c) continue;
    const start = m.end + c.index! + c[0].length - c[1].length;
    if (ms.some((x) => x.start <= start && start < x.end)) continue;
    const day = Number(c[1]);
    if (day < 1 || day > 31) continue;
    extra.push({ start, end: start + c[1].length, text: c[1], day, month: m.month, year: m.year });
  }
  return [...ms, ...extra].sort((a, b) => a.start - b.start);
}

function extractDates(ctx: Ctx) {
  const { line } = ctx;
  for (const sp of line.sents) {
    const ms = dateMentions(line, sp);
    if (!ms.length) continue;
    const sLow = line.low.slice(sp.start, sp.end);
    ms.forEach((m, i) => {
      const lo = i > 0 ? ms[i - 1].end : sp.start;
      const hi = i < ms.length - 1 ? ms[i + 1].start : sp.end;
      const win = line.low.slice(Math.max(lo, m.start - 45), Math.min(hi, m.end + 45));
      const after = line.low.slice(m.end, hi);
      let field: FieldKey | null = null;
      let cue: Span | null = null;
      // "10 September ka", "30 October ka (cheque)"
      if (/^\s*(?:ka|ki|का|की|wala|wali|वाला)\s*(?:tha|thi|hai|था|है)?\s*(?:[,.;।]|$)/u.test(after) && has(CHEQUE_CTX, sLow)) {
        field = "chequeDate";
        cue = { start: m.end, end: m.end + (after.match(/^\s*\S+/u)?.[0].length ?? 0) };
      }
      if (!field) {
        const c = nearestCue(line, m, lo, hi);
        if (c) {
          cue = c.span;
          if (c.field === "receive") {
            if (/memo|मेमो/.test(win)) field = "memoReceivedDate";
            else if (/notice|नोटिस/.test(win)) field = "noticeServedDate";
            else if (/memo|मेमो/.test(sLow)) field = "memoReceivedDate";
            else if (/notice|नोटिस/.test(sLow)) field = "noticeServedDate";
            else if (/(cheque|chek|चेक)/.test(win) && /(wapas|vapas|return|वापस)/.test(win)) field = "memoReceivedDate";
            else if (ctx.topic?.dateField === "memoReceivedDate" || ctx.topic?.dateField === "noticeServedDate") field = ctx.topic.dateField;
          } else field = c.field;
          if (field === "memoDate" && RECEIVE_RE.test(win)) field = "memoReceivedDate";
          if (field === "noticeSentDate" && SERVED_RE.test(win) && !/(bheja|bheji|sent|भेजा|प्रेषित|post)/.test(win)) field = "noticeServedDate";
        }
      }
      if (!field && !m.rel && ctx.topic?.dateField) field = ctx.topic.dateField;
      if (!field && !m.rel && has(CHEQUE_CTX, sLow) && /(diya|di|issued|gave|दिया|दी)/.test(sLow)) field = "chequeDate";
      m.field = field;
      m.cue = cue;
    });
    // self-corrections share one field
    for (let i = 0; i < ms.length - 1; i++) {
      const a = ms[i];
      const b = ms[i + 1];
      const gap = line.low.slice(a.end, b.start);
      if (gap.length > 30 || !CORRECTION_GAP.test(gap)) continue;
      const f = b.field ?? a.field;
      a.field = f;
      b.field = f;
      if (!a.month && b.month) Object.assign(a, { month: b.month, year: b.year });
      if (!b.month && a.month) Object.assign(b, { month: a.month, year: a.year });
    }
    for (const m of ms) {
      if (!m.field) continue;
      const field = m.field;
      let ref: ISODate | null = null;
      if (!m.month && !m.rel) {
        for (const f of CHRONO.slice(0, CHRONO.indexOf(field))) ref = ctx.book.get(f) ?? ref;
      }
      const iso = resolveDate(m, { asOf: ctx.asOf, prefer: "past", ref });
      if (!iso) continue;
      const s = Math.min(m.start, m.cue?.start ?? m.start);
      const e = Math.max(m.end, m.cue?.end ?? m.end);
      put(ctx, field, iso, s, e, !!m.rel);
    }
  }
}

/* ------------------------------------------------------------------ banks */

interface BankDef {
  hi: string;
  en: string;
  re: RegExp;
  /** match against the original text, case-sensitive (acronyms that are also words) */
  cs?: boolean;
}

const BANKS: BankDef[] = [
  { hi: "भारतीय स्टेट बैंक", en: "State Bank of India", re: rx("state bank of india|state bank|sbi|भारतीय स्टेट बैंक|स्टेट बैंक ऑफ़ इंडिया|स्टेट बैंक|एसबीआई") },
  { hi: "पंजाब एंड सिंध बैंक", en: "Punjab & Sind Bank", re: rx("punjab\\s*(?:&|and|n)\\s*sindh? bank|पंजाब एंड सिंध बैंक") },
  { hi: "पंजाब नेशनल बैंक", en: "Punjab National Bank", re: rx("punjab national bank|pnb|पंजाब नेशनल बैंक|पीएनबी") },
  { hi: "बैंक ऑफ़ बड़ौदा", en: "Bank of Baroda", re: rx("bank of baroda|baroda bank|बैंक ऑफ़ बड़ौदा|बैंक ऑफ बड़ौदा|बड़ौदा बैंक") },
  { hi: "बैंक ऑफ़ बड़ौदा", en: "Bank of Baroda", re: /\b(?:BoB|BOB)\b/g, cs: true },
  { hi: "केनरा बैंक", en: "Canara Bank", re: rx("canara bank|canara|केनरा बैंक|कैनरा बैंक") },
  { hi: "एचडीएफ़सी बैंक", en: "HDFC Bank", re: rx("hdfc bank|hdfc|एचडीएफ़सी बैंक|एचडीएफसी बैंक|एचडीएफ़सी|एचडीएफसी") },
  { hi: "आईसीआईसीआई बैंक", en: "ICICI Bank", re: rx("icici bank|icici|आईसीआईसीआई बैंक|आईसीआईसीआई") },
  { hi: "एक्सिस बैंक", en: "Axis Bank", re: rx("axis bank|axis|एक्सिस बैंक") },
  { hi: "कोटक महिंद्रा बैंक", en: "Kotak Mahindra Bank", re: rx("kotak mahindra bank|kotak mahindra|kotak bank|kotak|कोटक महिंद्रा बैंक|कोटक बैंक|कोटक") },
  { hi: "यूनियन बैंक ऑफ़ इंडिया", en: "Union Bank of India", re: rx("union bank of india|union bank|यूनियन बैंक ऑफ़ इंडिया|यूनियन बैंक ऑफ इंडिया|यूनियन बैंक") },
  { hi: "सेंट्रल बैंक ऑफ़ इंडिया", en: "Central Bank of India", re: rx("central bank of india|central bank|सेंट्रल बैंक ऑफ़ इंडिया|सेंट्रल बैंक ऑफ इंडिया|सेंट्रल बैंक") },
  { hi: "बैंक ऑफ़ महाराष्ट्र", en: "Bank of Maharashtra", re: rx("bank of maharashtra|बैंक ऑफ़ महाराष्ट्र|बैंक ऑफ महाराष्ट्र") },
  { hi: "बैंक ऑफ़ इंडिया", en: "Bank of India", re: rx("bank of india|बैंक ऑफ़ इंडिया|बैंक ऑफ इंडिया") },
  { hi: "बैंक ऑफ़ इंडिया", en: "Bank of India", re: /\bBOI\b/g, cs: true },
  { hi: "इंडियन ओवरसीज़ बैंक", en: "Indian Overseas Bank", re: rx("indian overseas bank|इंडियन ओवरसीज़ बैंक|इंडियन ओवरसीज बैंक") },
  { hi: "इंडियन ओवरसीज़ बैंक", en: "Indian Overseas Bank", re: /\bIOB\b/g, cs: true },
  { hi: "इंडियन बैंक", en: "Indian Bank", re: rx("indian bank|इंडियन बैंक") },
  { hi: "यूको बैंक", en: "UCO Bank", re: rx("uco bank|uco|यूको बैंक") },
  { hi: "आईडीबीआई बैंक", en: "IDBI Bank", re: rx("idbi bank|idbi|आईडीबीआई बैंक|आईडीबीआई") },
  { hi: "यस बैंक", en: "Yes Bank", re: rx("yes bank|यस बैंक") },
  { hi: "इंडसइंड बैंक", en: "IndusInd Bank", re: rx("indusind bank|indusind|इंडसइंड बैंक|इंडसइंड") },
  { hi: "आईडीएफ़सी फ़र्स्ट बैंक", en: "IDFC First Bank", re: rx("idfc first bank|idfc bank|idfc|आईडीएफ़सी फ़र्स्ट बैंक|आईडीएफसी") },
  { hi: "बंधन बैंक", en: "Bandhan Bank", re: rx("bandhan bank|बंधन बैंक") },
  { hi: "फ़ेडरल बैंक", en: "Federal Bank", re: rx("federal bank|फ़ेडरल बैंक|फेडरल बैंक") },
  { hi: "इलाहाबाद बैंक", en: "Allahabad Bank", re: rx("allahabad bank|इलाहाबाद बैंक") },
  { hi: "आर्यावर्त बैंक", en: "Aryavart Bank", re: rx("aryavart bank|aryavart|आर्यावर्त बैंक") },
];
const BANK_EN = new Map(BANKS.map((b) => [b.hi.normalize("NFC"), b.en]));

const PAYEE_CUE = rx(
  "jama|deposit|deposited|present|presented|lagaya|lagaaya|daala|dala|clearing|mera khata|mere khate|mera account|my account|my|mera|mere|meri|apne khate|apna khata|hamara|हमारा|जमा|प्रस्तुत|लगाया|मेरा|मेरे|मेरी|अपने खाते",
);
const DRAWEE_CUE = rx("cheque|chek|check|चेक|drawn|drawn on|issued|uska|uski|uske|unka|unki|unke|his|her|their|उसका|उसकी|उसके|उनका|उनकी|उनके|diya|दिया");
const BRANCH_WORD = rx("branch|shakha|शाखा");
const BANK_FILLER = /^\s*(?:bank\b|बैंक)?/u;

function branchNear(ctx: Ctx, s: number, e: number, sentEnd: number): { parts: string[]; end: number } | null {
  const { low } = ctx.line;
  let pos = e + (low.slice(e).match(BANK_FILLER)?.[0].length ?? 0);
  // ", ki branch Hazratganj" / "branch: Hazratganj"
  const br = low.slice(pos, sentEnd).match(/^\s*,?\s*(?:ki|ke|की|के)?\s*(?:branch|shakha|शाखा)\s*[:-]?\s*/u);
  if (br) {
    const p = readPlaceForward(ctx, pos + br[0].length, 3);
    if (p) return p;
  }
  // "Hazratganj ka", ", Hazratganj branch"
  const lead = low.slice(pos, sentEnd).match(/^\s*,?\s*/u);
  pos += lead?.[0].length ?? 0;
  if (!(lead?.[0].includes(",") && !/^\s*[\p{L}\p{M} ]{2,30}?\s+(?:branch|shakha|शाखा)/u.test(low.slice(pos, sentEnd)))) {
    const p = readPlaceForward(ctx, pos, 3);
    if (p && p.parts.length === 1) return p;
  }
  // "… account at the Gomti Nagar branch"
  const win = low.slice(e, Math.min(sentEnd, e + 60));
  const bw = win.match(new RegExp(BRANCH_WORD.source, "u"));
  if (bw) {
    const p = readPlaceBackward(ctx, e + bw.index!, 3);
    if (p && p.start >= e) return { parts: p.parts, end: e + bw.index! + bw[0].length };
  }
  // "Gomti Nagar branch of SBI"
  const before = low.slice(Math.max(0, s - 40), s);
  const bb = before.match(/(?:branch|shakha|शाखा)\s+(?:of\s+)?$/u) ?? before.match(/(?:wale|wali|वाले|वाली)\s+$/u);
  if (bb) {
    const p = readPlaceBackward(ctx, s - bb[0].length, 3);
    if (p) return { parts: p.parts, end: e };
  }
  return null;
}

function extractBanks(ctx: Ctx) {
  const { line } = ctx;
  const found: { def: BankDef; s: number; e: number }[] = [];
  for (const def of BANKS) {
    const hay = def.cs ? line.text : line.low;
    for (const m of hay.matchAll(def.re)) {
      const s = m.index!;
      const e = s + m[0].length;
      if (found.some((f) => s < f.e && e > f.s)) continue;
      found.push({ def, s, e });
    }
  }
  found.sort((a, b) => a.s - b.s);
  found.forEach((b, i) => {
    const si = sentIndex(line, b.s);
    const sp = line.sents[si];
    const lo = Math.max(sp.start, i > 0 ? found[i - 1].e : sp.start);
    const hi = Math.min(sp.end, i < found.length - 1 ? found[i + 1].s : sp.end);
    const branch = branchNear(ctx, b.s, b.e, hi);
    let branchParts = branch?.parts ?? [];
    let cityHi: string | null = null;
    if (branchParts.length >= 2 && lookupPlace(branchParts[branchParts.length - 1])?.isCity) {
      cityHi = lookupPlace(branchParts[branchParts.length - 1])!.cityHi;
      branchParts = branchParts.slice(0, -1);
    }
    const branchText = branchParts.join(" ").trim();
    const branchPlace = branchText ? lookupPlace(branchText) : null;
    if (branchPlace?.isCity) {
      cityHi = branchPlace.cityHi;
    }
    const end = branch?.end ?? b.e;
    if (!cityHi) {
      const after = line.low.slice(end, hi).match(/^\s*,\s*([\p{L}\p{M}]+)/u);
      cityHi = (after && lookupPlace(after[1])?.isCity ? lookupPlace(after[1])!.cityHi : null) ?? branchPlace?.cityHi ?? null;
    }
    if (!cityHi) {
      for (const t of wordsIn(line.text, sp.start, sp.end)) {
        const p = lookupPlace(t.w);
        if (p?.isCity) {
          cityHi = p.cityHi;
          break;
        }
      }
    }
    const branchHi = branchText && !branchPlace?.isCity ? (DEV.test(branchText) ? branchText.normalize("NFC") : toDevanagari(branchText)) : null;
    const value = [b.def.hi, branchHi ? `शाखा ${branchHi}` : null, cityHi].filter(Boolean).join(", ");

    // whose bank: nearest cue, verbs after the name in Hindi, before it in English
    let role: "payee" | "drawee" | null = null;
    let best = Infinity;
    const wA = line.english ? 2 : 1;
    const wB = line.english ? 1 : 2;
    for (const [r, re] of [["payee", PAYEE_CUE], ["drawee", DRAWEE_CUE]] as const) {
      for (const c of line.low.slice(end, Math.min(hi, end + 40)).matchAll(re)) {
        const d = c.index! * wA;
        if (d < best) [best, role] = [d, r];
      }
      const from = Math.max(lo, b.s - 60);
      for (const c of line.low.slice(from, b.s).matchAll(re)) {
        const d = (b.s - (from + c.index! + c[0].length) + 0.5) * wB;
        if (d < best) [best, role] = [d, r];
      }
    }
    if (!role) {
      const sLow = line.low.slice(sp.start, sp.end);
      if (new RegExp(PAYEE_CUE.source, "u").test(sLow)) role = "payee";
      else if (new RegExp(DRAWEE_CUE.source, "u").test(sLow)) role = "drawee";
      else if (!ctx.book.get("draweeBank")) role = "drawee";
    }
    if (!role) return;
    const tailCue = line.low.slice(end, Math.min(hi, end + 30)).match(/^\s*(?:ka|ki|के|का|की|mein|में|me)(?![\p{L}\p{M}])(?:\s+(?:jama\s+kiya(?:\s+tha)?|जमा\s+किया))?/u);
    const qEnd = end + (tailCue?.[0].length ?? 0);
    if (role === "payee") {
      put(ctx, "payeeBank", value, b.s, qEnd);
      if (cityHi) put(ctx, "payeeDistrict", cityHi, b.s, qEnd);
    } else put(ctx, "draweeBank", value, b.s, qEnd);
  });
}

/* --------------------------------------------------- reason, court */

const REASONS: [RegExp, string][] = [
  [
    rx(
      "funds?\\s+insufficient|insufficient\\s+(?:funds?|balance)|insufficient|fund\\s+(?:nahi|kam)|balance\\s+(?:nahi|kam)|paise?\\s+nahi\\s+the|अपर्याप्त\\s+निधि|अपर्याप्त|पैसे\\s+नहीं\\s+थे|बैलेंस\\s+नहीं",
    ),
    "अपर्याप्त निधि",
  ],
  [rx("payment\\s+stopp?ed|stop\\s+payment|stopped\\s+payment|payment\\s+rok\\w*|भुगतान\\s+रोक\\S*|पेमेंट\\s+रोक\\S*"), "आहर्ता द्वारा भुगतान रोका गया"],
  [
    rx(
      "signatures?\\s+(?:mismatch|differ|differs|different|do not match|don't match|nahi mil\\w*|alag|galat)|sign\\s+(?:mismatch|nahi mil\\w*|alag|galat)|हस्ताक्षर\\s+(?:भिन्न|अलग|मेल नहीं)",
    ),
    "हस्ताक्षर भिन्न",
  ],
  [rx("account\\s+(?:was\\s+|is\\s+)?closed|khata\\s+band|खाता\\s+बंद"), "खाता बंद"],
  [rx("exceeds?\\s+arrangement|व्यवस्था\\s+से\\s+अधिक"), "व्यवस्था से अधिक"],
];

function extractReason(ctx: Ctx) {
  const { low } = ctx.line;
  for (const [re, value] of REASONS) {
    for (const m of low.matchAll(re)) {
      let e = m.index! + m[0].length;
      const tail = low.slice(e).match(/^\s*(?:likha|likh|लिखा)(?:\s+(?:tha|hua|था|हुआ))?/u);
      if (tail) e += tail[0].length;
      put(ctx, "dishonourReason", value, m.index!, e);
    }
  }
}

const COURT_TYPES: [RegExp, string][] = [
  [rx("acjm|a\\.c\\.j\\.m|additional chief judicial magistrate|अपर मुख्य न्यायिक मजिस्ट्रेट|एसीजेएम"), "अपर मुख्य न्यायिक मजिस्ट्रेट"],
  [rx("cjm|c\\.j\\.m|chief judicial magistrate|मुख्य न्यायिक मजिस्ट्रेट|सीजेएम"), "मुख्य न्यायिक मजिस्ट्रेट"],
  [rx("special (?:judicial )?magistrate|ni act court|n\\.i\\. act court|विशेष न्यायिक मजिस्ट्रेट"), "विशेष न्यायिक मजिस्ट्रेट (एन.आई. एक्ट)"],
  [rx("jmfc|judicial magistrate|jm|न्यायिक मजिस्ट्रेट"), "न्यायिक मजिस्ट्रेट प्रथम श्रेणी"],
];
const COURT_GENERIC = rx("court|kachehri|kachahri|kachheri|adalat|अदालत|न्यायालय|कोर्ट|कचहरी", "u");
const COURT_DISTRICT_OVERRIDE: Record<string, string> = { "नोएडा": "गौतम बुद्ध नगर" };

function extractCourt(ctx: Ctx) {
  const { line } = ctx;
  for (const sp of line.sents) {
    const sLow = line.low.slice(sp.start, sp.end);
    let type: string | null = null;
    let at = -1;
    let len = 0;
    for (const [re, t] of COURT_TYPES) {
      const m = sLow.match(new RegExp(re.source, "u"));
      if (m) {
        type = t;
        at = m.index!;
        len = m[0].length;
        break;
      }
    }
    if (!type) {
      const g = sLow.match(COURT_GENERIC);
      if (!g) continue;
      at = g.index!;
      len = g[0].length;
    }
    let district: string | null = null;
    let dPos = -1;
    for (const t of wordsIn(line.text, sp.start, sp.end)) {
      const p = lookupPlace(t.w);
      if (p?.isCity && (dPos < 0 || Math.abs(t.s - sp.start - at) < Math.abs(dPos - sp.start - at))) {
        district = p.cityHi;
        dPos = t.s;
      }
    }
    if (district) district = COURT_DISTRICT_OVERRIDE[district.normalize("NFC")] ?? district;
    if (!type && !district) continue;
    const s = Math.min(sp.start + at, dPos >= 0 ? dPos : sp.start + at);
    const e = Math.max(sp.start + at + len, dPos >= 0 ? dPos + 2 : 0);
    if (type) put(ctx, "court", district ? `${type}, ${district}` : type, s, e);
    else put(ctx, "court", `मुख्य न्यायिक मजिस्ट्रेट, ${district}`, s, e);
    if (district) put(ctx, "courtDistrict", district, s, e);
  }
}

/* ----------------------------------------------------------- bare answers */

function bareAnswers(ctx: Ctx, usedSents: Set<number>) {
  const t = ctx.topic;
  if (!t || !t.party) return;
  const { line } = ctx;
  line.sents.forEach((sp, si) => {
    if (usedSents.has(si)) return;
    const toks = wordsIn(line.text, sp.start, sp.end);
    if (!toks.length || toks.length > 7) return;
    const lead = toks[0].w.toLowerCase();
    const skip = ["haan", "han", "ji", "jee", "हाँ", "हां", "जी", "yes"].includes(lead) ? 1 : 0;
    const rest = toks.slice(skip);
    if (!rest.length) return;
    const places = rest.filter((x) => isPlaceWord(x.w)).length;
    const allPlaceish = rest.every((x) => isPlaceToken(x.w, ctx));
    if (t.address && allPlaceish && places > 0) {
      const from = rest[0].s;
      const parts = placeParts(line.text.slice(from, rest[rest.length - 1].e));
      put(ctx, t.party === "accused" ? "accusedAddress" : "complainantAddress", placeHi(parts, null), from, sp.end);
      return;
    }
    const nameToks = rest.filter((x) => !HONORIFIC.has(x.w.toLowerCase().normalize("NFC")));
    const honor = rest.length > nameToks.length;
    const allName = nameToks.length >= 1 && nameToks.length <= 4 && nameToks.every((x) => isNameWord(x.w));
    const confident = allName && (honor || nameToks.length >= 2 || nameToks.some((x) => nameKind(x.w)));
    if (!confident || places > 0) return;
    const { hi } = personFrom(nameToks.map((x) => x.w));
    if (t.father) {
      // a bare name whose surname belongs to the other party is not this party's father
      const party = partyForName({ ...ctx, topic: t }, hi, "", 0) ?? t.party;
      put(ctx, party === "accused" ? "accusedFather" : "complainantFather", hi, rest[0].s, sp.end);
    } else if (t.name) {
      put(ctx, t.party === "accused" ? "accusedName" : "complainantName", hi, rest[0].s, sp.end);
    }
  });
}

/* ---------------------------------------------------------------- summary */

const REASON_EN: Record<string, string> = {
  "अपर्याप्त निधि": "funds insufficient",
  "आहर्ता द्वारा भुगतान रोका गया": "payment stopped by drawer",
  "हस्ताक्षर भिन्न": "signature differs",
  "खाता बंद": "account closed",
  "व्यवस्था से अधिक": "exceeds arrangement",
};

function bankEn(v: string | null | undefined): string | null {
  if (!v) return null;
  const name = v.split(",")[0].trim().normalize("NFC");
  return BANK_EN.get(name) ?? toRoman(name);
}

function summarise(f: Partial<Facts>, client: string, accused: string, missing: FieldKey[]): string {
  const v = (k: FieldKey) => f[k]?.value ?? null;
  const low = (k: FieldKey) => (f[k]?.confidence === "low" ? " (unsure)" : "");
  const parts: string[] = [];
  const who = `${client || "The client"} vs ${accused || "an unnamed accused"}`;
  let cheque = "";
  if (v("amount")) cheque += `₹${formatINR(Number(v("amount")))} `;
  cheque += "cheque";
  if (v("chequeNo")) cheque += ` no. ${v("chequeNo")}`;
  if (v("chequeDate")) cheque += ` dated ${fmtShort(v("chequeDate")!)}${low("chequeDate")}`;
  const bank = bankEn(v("draweeBank"));
  if (bank) cheque += ` on ${bank}`;
  parts.push(`${who}: ${cheque}.`);
  const events: string[] = [];
  if (v("presentedDate")) events.push(`presented ${fmtShort(v("presentedDate")!)}${low("presentedDate")}`);
  if (v("memoDate")) {
    const r = v("dishonourReason");
    events.push(`returned ${fmtShort(v("memoDate")!)}${low("memoDate")}${r ? ` (${REASON_EN[r.normalize("NFC")] ?? toRoman(r)})` : ""}`);
  } else if (v("dishonourReason")) events.push(`returned (${REASON_EN[v("dishonourReason")!] ?? toRoman(v("dishonourReason")!)})`);
  if (v("memoReceivedDate")) events.push(`memo received ${fmtShort(v("memoReceivedDate")!)}${low("memoReceivedDate")}`);
  if (v("noticeSentDate")) events.push(`notice sent ${fmtShort(v("noticeSentDate")!)}${low("noticeSentDate")}`);
  if (v("noticeServedDate")) events.push(`served ${fmtShort(v("noticeServedDate")!)}${low("noticeServedDate")}`);
  if (events.length) parts.push(`${events[0][0].toUpperCase()}${events[0].slice(1)}${events.length > 1 ? `, ${events.slice(1).join(", ")}` : ""}.`);
  const crit = missing.filter((k) => FIELDS.find((x) => x.key === k)?.critical);
  if (crit.length) parts.push(`Still needed: ${crit.map((k) => FIELDS.find((x) => x.key === k)!.label.toLowerCase()).join(", ")}.`);
  return parts.join(" ");
}

/* -------------------------------------------------------------------- API */

const YES_START = /^\s*(?:haan|han|haanji|ji haan|ji|yes|yeah|right|correct|sahi|bilkul|हाँ|हां|जी)\b/iu;

export function extractCase(lines: TranscriptLine[], opts: ExtractOpts): ExtractResult {
  const L = prepare(lines ?? []);
  const book = new Book();
  const accused = findAccused(L);
  const complainant = findComplainant(L, accused, opts);
  const people = { complainant, accused };
  const nameSrc = (p: Person): Src => ({ role: "client", question: false, line: L.find((l) => l.at === p.ev.at)?.i ?? 0 });
  if (complainant) book.set("complainantName", complainant.hi, complainant.ev, complainant.conf, nameSrc(complainant));
  if (accused) book.set("accusedName", accused.hi, accused.ev, accused.conf, nameSrc(accused));

  let topic: Topic | null = null;
  let proposed: { field: FieldKey; value: string }[] = [];
  // with no recognisable advocate (plain paragraphs), questions still set the topic
  const noAdvocate = !L.some((l) => l.role === "advocate");
  let prevAsked = false;
  for (const line of L) {
    const src: Src = { role: line.role, question: line.role === "advocate" && line.question, line: line.i };
    const asks = line.role === "advocate" || (noAdvocate && /\?\s*$/.test(line.text));
    if (asks) {
      const t = topicOf({ people }, line);
      topic = topic && prevAsked ? mergeTopics(topic, t) : t;
    } else if (proposed.length && YES_START.test(line.text)) {
      for (const p of proposed) {
        const f = book.facts[p.field];
        if (f && f.value === p.value && f.confidence === "low" && !HEDGE.test(line.low)) f.confidence = "high";
      }
    }
    if (line.role !== "advocate") proposed = [];
    prevAsked = asks;
    const ctx: Ctx = { line, book, asOf: opts.asOf, topic: asks ? null : topic, people, src };
    const before = JSON.stringify(book.facts);
    const used = new Set<number>([...extractFathers(ctx), ...extractAddresses(ctx)]);
    extractDebt(ctx);

    // spans a cheque number or an amount must not be read from
    const dateSpans: Span[] = [];
    for (const sp of line.sents) for (const m of dateMentions(line, sp)) dateSpans.push({ start: m.start, end: m.end });
    const nos = findChequeNos(line, dateSpans, !!ctx.topic?.chequeNo);
    const amounts = findAmounts(line, [...dateSpans, ...nos.map((n) => ({ start: n.end - n.value.length, end: n.end }))], !!ctx.topic?.amount);
    const amountValues = new Set(amounts.map((a) => a.value));
    for (const n of nos.filter((x) => !amountValues.has(x.value))) {
      const back = line.low.slice(Math.max(0, n.start - 30), n.start);
      const cw = [...back.matchAll(CHEQUE_CTX)].pop();
      put(ctx, "chequeNo", n.value, cw ? n.start - back.length + cw.index! : n.start, n.end);
    }
    for (const a of amounts) put(ctx, "amount", a.value, a.start, a.end);

    extractBanks(ctx);
    extractDates(ctx);
    extractReason(ctx);
    extractCourt(ctx);
    bareAnswers(ctx, used);

    if (line.role === "advocate" && line.question && JSON.stringify(book.facts) !== before) {
      proposed = (Object.keys(book.facts) as FieldKey[])
        .filter((k) => book.src[k]?.line === line.i)
        .map((k) => ({ field: k, value: book.facts[k]!.value! }));
    }
  }

  const facts = book.facts;
  const missing = FIELDS.map((f) => f.key).filter((k) => !facts[k]?.value);

  const cHi = facts.complainantName?.value ?? "";
  const aHi = facts.accusedName?.value ?? "";
  const cRoman = complainant && cHi === complainant.hi ? complainant.roman : cHi ? toRoman(cHi) : "";
  const aRoman = accused && aHi === accused.hi ? accused.roman : aHi ? toRoman(aHi) : "";
  const last = (s: string) => s.replace(/\./g, "").trim().split(/\s+/).pop() ?? "";
  const firm = (s: string) => /\b(traders|enterprises|industries|stores|textiles|agency|agencies|company|co|ltd|limited|pvt)\b/i.test(s);
  const cShort = cRoman ? (firm(cRoman) ? cRoman : last(cRoman)) : "";
  const aShort = aRoman ? (firm(aRoman) ? aRoman : last(aRoman)) : "";
  const title = cShort && aShort ? `${cShort} vs ${aShort}` : cShort ? `${cShort} · cheque bounce` : aShort ? `Complaint vs ${aShort}` : "";

  const aliasRoman = [cRoman, aRoman].flatMap((n) => {
    const w = n.replace(/\./g, "").toLowerCase().split(/\s+/).filter((x) => x.length >= 3);
    return w.length > 1 ? [w[w.length - 1], ...w.slice(0, -1)] : w;
  });
  const aliasHi = [cHi, aHi].flatMap((n) => {
    const w = n.split(/\s+/).filter((x) => [...x].length >= 2);
    return w.length > 1 ? [w[w.length - 1], ...w.slice(0, -1)] : w;
  });
  const aliases = [...new Set([...aliasRoman, ...aliasHi])];

  let hi = 0;
  let en = 0;
  for (const l of L) {
    const sc = langScore(l.text);
    hi += sc.hi;
    en += sc.en;
  }
  const ratio = hi + en ? hi / (hi + en) : 1;
  const lang: ExtractResult["lang"] = ratio >= 0.65 ? "hi" : ratio <= 0.25 ? "en" : "mixed";

  return {
    facts,
    clientName: cRoman,
    clientNameHi: cHi,
    accusedNameHi: aHi,
    title,
    aliases,
    summary: summarise(facts, cRoman, aRoman, missing),
    missing,
    lang,
  };
}
