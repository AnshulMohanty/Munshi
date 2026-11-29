/**
 * Offline command understanding for Hindi / Hinglish / English dictation.
 * Runs with no API key. Deterministic, so the core demo never depends on a network call.
 */
import type { ISODate } from "../law/dates";
import { devanagariToAsciiDigits, parseSpokenAmount } from "../law/hindi";
import { findDates, resolveDate, type DateMention } from "../law/spoken";
import type { FieldKey, Facts } from "../types";
import { emptyIntent, type FieldUpdate, type Intent } from "./intent";
import { formalDelayReason } from "./reason";

export type PendingKind = "confirm" | "field" | "delay_reason" | "pick_case" | "send_note";

export interface ParseCtx {
  asOf: ISODate;
  pending: { kind: PendingKind; field?: FieldKey } | null;
  facts: Facts | null;
  cases: { id: string; aliases: string[] }[];
}

const YES = new Set([
  "haan", "han", "haa", "ha", "haanji", "hanji", "ji", "yes", "yeah", "yep", "ok", "okay", "theek", "thik", "sahi",
  "bilkul", "correct", "confirm", "bhejo", "हाँ", "हां", "जी", "ठीक", "सही", "बिल्कुल",
]);
const NO = new Set(["nahi", "nahin", "na", "no", "nope", "galat", "mat", "cancel", "ruko", "नहीं", "ना", "गलत", "मत", "रुको"]);

const CUES: { field: FieldKey; re: RegExp }[] = [
  { field: "noticeServedDate", re: /(serve|served|tameel|tamil|tamel|mil gaya|mila|receive|received|deliver|delivered|प्राप्त|तामील|मिला|सर्व)/g },
  { field: "noticeSentDate", re: /(bheja|bheji|bhej diya|sent|dispatch|dispatched|post kiya|भेजा|भेजी|प्रेषित)/g },
  { field: "memoDate", re: /(memo|return|returned|bounce|bounced|wapas|dishonour|मेमो|वापस|बाउंस)/g },
  { field: "presentedDate", re: /(present|presented|lagaya|jama|deposit|प्रस्तुत|लगाया|जमा)/g },
  { field: "chequeDate", re: /(cheque ki date|cheque date|dated|cheque ki tareekh|चेक की तारीख)/g },
  { field: "noticeSentDate", re: /(notice|नोटिस)/g },
];

const DISTRICTS: Record<string, string> = {
  lucknow: "लखनऊ", kanpur: "कानपुर", varanasi: "वाराणसी", banaras: "वाराणसी", prayagraj: "प्रयागराज",
  allahabad: "प्रयागराज", agra: "आगरा", meerut: "मेरठ", ghaziabad: "ग़ाज़ियाबाद", noida: "गौतम बुद्ध नगर",
  gorakhpur: "गोरखपुर", bareilly: "बरेली", jaipur: "जयपुर", indore: "इंदौर", bhopal: "भोपाल", patna: "पटना",
  "लखनऊ": "लखनऊ", "कानपुर": "कानपुर", "वाराणसी": "वाराणसी",
};

function norm(text: string) {
  return devanagariToAsciiDigits(text).toLowerCase().replace(/[“”"'‘’]/g, "").replace(/\s+/g, " ").trim();
}

function words(s: string) {
  return s.split(/[\s,.!?।…;:]+/).filter(Boolean);
}

export function isYes(text: string): boolean {
  const w = words(norm(text));
  return w.length > 0 && w.length <= 5 && YES.has(w[0]) && !w.some((x) => NO.has(x));
}
export function isNo(text: string): boolean {
  const w = words(norm(text));
  return w.length > 0 && w.length <= 5 && NO.has(w[0]);
}

/** Assign every date mention in a sentence to a case-card field using nearby verbs/nouns. */
export function extractDateUpdates(text: string, ctx: ParseCtx): FieldUpdate[] {
  // same transform findDates() uses, so character positions line up
  const t = devanagariToAsciiDigits(text).toLowerCase();
  const mentions = findDates(text).filter((m) => !m.rel || m.rel !== "today");
  const assigned: { m: DateMention; field: FieldKey }[] = [];

  mentions.forEach((m, i) => {
    const prevEnd = i > 0 ? mentions[i - 1].end : 0;
    const nextStart = i < mentions.length - 1 ? mentions[i + 1].start : t.length;
    const after = t.slice(m.end, Math.min(nextStart, m.end + 40));
    const before = t.slice(Math.max(prevEnd, m.start - 40), m.start);
    let best: { field: FieldKey; dist: number } | null = null;
    for (const cue of CUES) {
      for (const c of after.matchAll(cue.re)) {
        const dist = c.index!;
        if (!best || dist < best.dist) best = { field: cue.field, dist };
      }
    }
    if (!best) {
      for (const cue of CUES) {
        for (const c of before.matchAll(cue.re)) {
          const dist = before.length - (c.index! + c[0].length) + 0.5;
          if (!best || dist < best.dist) best = { field: cue.field, dist };
        }
      }
    }
    if (best) assigned.push({ m, field: best.field });
  });

  const out: FieldUpdate[] = [];
  const resolved = new Map<FieldKey, ISODate>();
  for (let i = 0; i < assigned.length; i++) {
    const { m, field } = assigned[i];
    const ref = field === "noticeServedDate"
      ? resolved.get("noticeSentDate") ?? ctx.facts?.noticeSentDate.value ?? null
      : field === "memoDate"
        ? resolved.get("presentedDate") ?? ctx.facts?.presentedDate.value ?? null
        : null;
    const iso = resolveDate(m, { asOf: ctx.asOf, prefer: "past", ref });
    if (!iso) continue;
    const existing = out.findIndex((u) => u.field === field);
    if (existing >= 0) {
      // Same field twice is a self-correction ("12 October… nahi, 14 October"): the last value wins.
      const prev = out[existing].value;
      out.splice(existing, 1);
      out.push({ field, value: iso, previous: prev, relative: !!m.rel });
    } else {
      out.push({ field, value: iso, previous: null, relative: !!m.rel });
    }
    resolved.set(field, iso);
  }
  return out;
}

function extractCourt(t: string): FieldUpdate[] {
  const district = Object.keys(DISTRICTS).find((d) => t.includes(d));
  const hasCourt = /(cjm|acjm|magistrate|court|kachehri|kachahri|अदालत|न्यायालय|मजिस्ट्रेट|कोर्ट|सीजेएम|कचहरी)/.test(t);
  if (!district || !hasCourt) return [];
  const dHi = DISTRICTS[district];
  const type = /acjm|additional|अपर/.test(t)
    ? "अपर मुख्य न्यायिक मजिस्ट्रेट"
    : /(judicial magistrate|jm\b|first class)/.test(t) && !/cjm/.test(t)
      ? "न्यायिक मजिस्ट्रेट प्रथम श्रेणी"
      : "मुख्य न्यायिक मजिस्ट्रेट";
  return [
    { field: "court", value: `${type}, ${dHi}`, previous: null, relative: false },
    { field: "courtDistrict", value: dHi, previous: null, relative: false },
  ];
}

function extractAmount(t: string): FieldUpdate[] {
  if (!/(amount|rakam|raqam|raashi|rashi|paisa|paise|rupaye|rupees|rupay|lakh|lac|hazaar|hazar|hajar|crore|₹|राशि|रकम|रुपये|लाख|हज़ार|हजार)/.test(t)) return [];
  const n = parseSpokenAmount(t);
  return n ? [{ field: "amount", value: String(n), previous: null, relative: false }] : [];
}

function extractChequeNo(t: string): FieldUpdate[] {
  const m = t.match(/(?:cheque|chek|चेक)\s*(?:number|no\.?|nambar|nmbr|संख्या|नंबर)?\s*(\d{4,9})/);
  return m ? [{ field: "chequeNo", value: m[1], previous: null, relative: false }] : [];
}

const PURPOSES: [RegExp, string][] = [
  [/(gawahi|gavahi|gawaahi|saakshya|sakshya|evidence|witness|गवाही|साक्ष्य)/, "Evidence"],
  [/(bahas|behas|argument|arguments|बहस)/, "Arguments"],
  [/(bayan|statement|313|351|बयान)/, "Statement of accused"],
  [/(faisla|faisala|judgment|judgement|order|फैसला|निर्णय)/, "Judgment"],
  [/(summon|samman|सम्मन)/, "Summons"],
  [/(hazri|haziri|haajri|appearance|हाजिरी|हाज़िरी)/, "Appearance"],
  [/(cognizance|sangyan|संज्ञान)/, "Cognizance hearing"],
];

function matchCaseRef(t: string, ctx: ParseCtx): string | null {
  // explicit "<name> case" / "<name> ka case" / "<name> wala"
  const m = t.match(/([\p{L}\p{M}]+)\s+(?:ji\s+)?(?:ka\s+|ke\s+|wala\s+|wale\s+|vala\s+)?(?:case|matter|केस|मामला|मामले)/u);
  if (m && !["is", "iska", "iske", "us", "uska", "yeh", "ye", "this", "the", "138"].includes(m[1])) return m[1];
  for (const c of ctx.cases) {
    const hit = c.aliases.find((a) => new RegExp(`(^|[^\\p{L}])${a.toLowerCase()}([^\\p{L}]|$)`, "u").test(t));
    if (hit) return hit;
  }
  return null;
}

export function parseOffline(text: string, ctx: ParseCtx): Intent {
  const t = norm(text);
  const w = words(t);

  // Answers to a question Munshi just asked
  if (isYes(text)) return emptyIntent("confirm");
  if (isNo(text)) return emptyIntent("deny");

  if (ctx.pending?.kind === "pick_case") {
    const ref = matchCaseRef(t, ctx) ?? w[0] ?? null;
    return { ...emptyIntent("switch_case"), caseRef: ref };
  }
  // A full command beats a pending question ("bana do", "agli tareekh", "print" …).
  const strongCommand = /(complaint|parivad|parivaad|परिवाद|shikayat|(^|\s)138(\s|$)|condonation|notice bana|bana do|banao|draft|agli tareekh|agli tarikh|next date|print|download|aakhri tareekh|vakalat|वकालत|affidavit|halafnama|शपथ|143\s?a|143क|interim|antarim)/.test(t);
  if (ctx.pending?.kind === "delay_reason" && w.length >= 2 && !strongCommand) {
    return { ...emptyIntent("delay_reason"), reasonText: text.trim(), reasonHi: formalDelayReason(text, ctx.asOf) };
  }
  if (ctx.pending?.kind === "field" && ctx.pending.field && !strongCommand) {
    const f = ctx.pending.field;
    if (/Date$/.test(f)) {
      const cued = extractDateUpdates(text, ctx);
      if (cued.some((u) => u.field === f)) return { ...emptyIntent("set_fields"), updates: cued };
      const m = findDates(text)[0];
      const ref = f === "noticeServedDate" ? ctx.facts?.noticeSentDate.value ?? null : null;
      const iso = m ? resolveDate(m, { asOf: ctx.asOf, prefer: "past", ref }) : null;
      if (iso) {
        const extra = extractDateUpdates(text, ctx).filter((u) => u.field !== f);
        return { ...emptyIntent("set_fields"), updates: [{ field: f, value: iso, previous: null, relative: !!m!.rel }, ...extra] };
      }
    }
    if (f === "amount") {
      const a = extractAmount(t);
      if (a.length) return { ...emptyIntent("set_fields"), updates: a };
    }
  }

  // Export / print (short commands like "print karo" are fine)
  if (/(print|download|docx|pdf|word file|nikalo|nikaal|निकालो|प्रिंट|डाउनलोड)/.test(t) && !/(complaint|parivad|notice).*(bana|draft)/.test(t)) {
    return { ...emptyIntent("export"), format: /pdf/.test(t) ? "pdf" : "docx" };
  }

  if (w.length < 3) return { ...emptyIntent("unknown"), unknownReason: "too_short" };

  // Hearing diary: "Gupta case, agli tareekh 14 January, gawahi"
  if (/(agli|agla|next|अगली|अगला)\s*(tareekh|tarikh|date|peshi|hearing|तारीख|पेशी)|(tareekh|date|peshi)\s*(lagi|padi|mili|di)/.test(t)) {
    const dm = findDates(text).find((m) => !(m.rel === "today"));
    const iso = dm ? resolveDate(dm, { asOf: ctx.asOf, prefer: "future" }) : null;
    const purpose = PURPOSES.find(([re]) => re.test(t))?.[1] ?? "Hearing";
    return { ...emptyIntent("add_hearing"), caseRef: matchCaseRef(t, ctx), date: iso, dateRelative: !!dm?.rel, purpose };
  }

  // Ask: last date / today's hearings
  if (/(aakhri|akhri|aakhiri|last|antim|आखिरी|अंतिम)\s*(tareekh|tarikh|date|din|तारीख|तिथि)/.test(t) && !/(bana|draft)/.test(t)) {
    return { ...emptyIntent("ask"), topic: "last_date" };
  }
  if (/(peshi|peshiyan|hearing|hearings|cases|पेशी|पेशियां|सुनवाई)/.test(t) && /(kitni|kitne|kaun|kya|which|how many|list|कितनी|कौन)/.test(t)) {
    return { ...emptyIntent("ask"), topic: /(kal|tomorrow|कल)/.test(t) ? "hearings_tomorrow" : "hearings_today" };
  }

  // Add a section: "420 IPC bhi laga do"
  const sec = t.match(/(?:dhara|section|sec|धारा|u\/s)?\s*(\d{2,3}[a-z]?)\s*(ipc|crpc|bns|bnss|ni act|आईपीसी)/) ??
    t.match(/(?:dhara|section|धारा)\s*(\d{2,3}[a-z]?)/);
  if (sec && /(laga|lagao|jod|jodo|add|include|लगा|जोड़|जोड)/.test(t)) {
    return { ...emptyIntent("add_section"), section: sec[1], act: sec[2] ?? null };
  }

  // Drafting
  const isComplaint = /(complaint|parivad|parivaad|परिवाद|shikayat|शिकायत|(^|\s)138(\s|$|ka|ki))/.test(t);
  const isCondonation = /(condonation|delay application|vilamb|विलंब|deri ki|maafi|kshama|क्षमा)/.test(t);
  const isNotice = /(legal notice|notice|नोटिस)/.test(t) && /(bana|banao|draft|taiyaar|tayyar|likh|prepare|बना|तैयार|लिख)/.test(t) && !isComplaint;
  const isInterim = /(143\s?a|143 ?क|interim|antarim|अंतरिम|bees pratishat|20 ?(percent|%|प्रतिशत))/.test(t);
  const isAffidavit = /(affidavit|halafnama|halfnama|हलफ़?नामा|shapath|शपथ|(^|\s)145(\s|$))/.test(t);
  const isVakalat = /(vakalat|wakalat|vakalatnama|वकालतनामा|वकालत)/.test(t);
  const verb = /(bana|banao|banado|draft|taiyaar|tayyar|likh|likho|prepare|ready|बना|तैयार|लिख|ड्राफ्ट)/.test(t);
  const updates = [...extractDateUpdates(text, ctx), ...extractCourt(t), ...extractChequeNo(t), ...extractAmount(t)];

  if ((isInterim || isAffidavit || isVakalat) && verb) {
    return { ...emptyIntent("draft"), doc: isVakalat ? "vakalatnama" : isInterim ? "interim" : "affidavit", updates };
  }
  if ((isComplaint || isCondonation || isNotice) && (verb || updates.length)) {
    return { ...emptyIntent("draft"), doc: isCondonation ? "condonation" : isNotice ? "notice" : "complaint", updates };
  }

  // Delay reason said without being asked
  if (/(hospital|admit|bimar|beemar|out of station|bahar tha|accident|dehant|अस्पताल|बीमार)/.test(t) && /(se|tak|से|तक)/.test(t)) {
    return { ...emptyIntent("delay_reason"), reasonText: text.trim(), reasonHi: formalDelayReason(text, ctx.asOf) };
  }

  // Send client update
  if (/(client ko|clients ko|muvakkil|mu?akkil|whatsapp|update bhej|bhej do|send|क्लाइंट|भेज)/.test(t)) {
    return { ...emptyIntent("send_update"), caseRef: matchCaseRef(t, ctx) };
  }

  // Switch case
  if (/(kholo|open|dikhao|खोलो|दिखाओ)/.test(t)) {
    const ref = matchCaseRef(t, ctx);
    if (ref) return { ...emptyIntent("switch_case"), caseRef: ref };
  }

  // Plain field edits: "amount 3 lakh 75 hazaar karo", "notice 14 October ko bheja tha"
  if (updates.length) return { ...emptyIntent("set_fields"), updates };

  return { ...emptyIntent("unknown"), unknownReason: "no_intent" };
}
