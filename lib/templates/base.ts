import type { CaseFile, FieldKey } from "../types";
import type { LimitationResult } from "../law/limitation";
import { fmtDot, type ISODate } from "../law/dates";
import { amountToHindiWords, formatINR } from "../law/hindi";

/** A run of text inside a paragraph. Typed runs let the UI highlight, verify and explain. */
export type Seg =
  | string
  | { f: FieldKey; t: string }            // value from the case card (highlights when it changes)
  | { blank: FieldKey; t: string }        // value still missing
  | { cite: string; t: string }           // citation, verified against the whitelist
  | { law: string; t: string }            // old-law → new-law update chip
  | { ai: true; segs: Seg[] };            // narrative written by the AI

export type ParaKind =
  | "court" | "caseno" | "party" | "versus" | "title" | "salute" | "body"
  | "head" | "prayer" | "sign" | "verify" | "annex" | "meta" | "to";

export interface Para {
  id: string;
  kind: ParaKind;
  n?: number;
  segs: Seg[];
  /** for the sign block: right-aligned lines */
  right?: Seg[][];
}

export interface Advocate {
  name: string;
  nameEn: string;
  enrolment: string;
  chamber: string;
}

export interface TemplateCtx {
  c: CaseFile;
  lim: LimitationResult;
  asOf: ISODate;
  advocate: Advocate;
  /** language of the document; Hindi when not set */
  lang?: "hi" | "en";
}

export interface RenderedDoc {
  kind: string;
  title: string;
  titleEn: string;
  paras: Para[];
}

/* ---------- helpers ---------- */

export function val(ctx: TemplateCtx, f: FieldKey): string | null {
  return ctx.c.facts[f]?.value ?? null;
}

const BLANK = "__________";

/** A case-card value, formatted for the document. */
export function v(ctx: TemplateCtx, f: FieldKey): Seg {
  const raw = val(ctx, f);
  if (!raw) return { blank: f, t: BLANK };
  if (/Date$/.test(f)) return { f, t: fmtDot(raw) };
  if (f === "amount") return { f, t: `₹${formatINR(Number(raw))}/-` };
  return { f, t: raw };
}

export function words(ctx: TemplateCtx): Seg {
  const raw = val(ctx, "amount");
  if (!raw) return { blank: "amount", t: BLANK };
  return { f: "amount", t: amountToHindiWords(Number(raw)) };
}

/** A computed date, tied to the case-card field it derives from. */
export function derived(date: ISODate | null, from: FieldKey): Seg {
  if (!date) return { blank: from, t: BLANK };
  return { f: from, t: fmtDot(date) };
}

export function cite(id: string, t: string): Seg {
  return { cite: id, t };
}

/** Expand {{placeholders}} in AI-written text into typed runs. */
export function fill(text: string, ctx: TemplateCtx): Seg[] {
  const out: Seg[] = [];
  const re = /\{\{(\w+)\}\}/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    const key = m[1];
    if (key === "amountWords") out.push(words(ctx));
    else if (key in ctx.c.facts) out.push(v(ctx, key as FieldKey));
    else out.push(m[0]);
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function segText(s: Seg): string {
  if (typeof s === "string") return s;
  if ("ai" in s) return s.segs.map(segText).join("");
  return s.t;
}

export function paraText(p: Para): string {
  const main = p.segs.map(segText).join("");
  const right = p.right?.map((line) => line.map(segText).join("")).join("\n") ?? "";
  return right ? `${main}\n${right}` : main;
}

/* ---------- shared blocks ---------- */

export function courtBlock(ctx: TemplateCtx, prefix: string): Para[] {
  const year = ctx.asOf.slice(0, 4);
  return [
    { id: `${prefix}-court`, kind: "court", segs: ["न्यायालय श्रीमान ", v(ctx, "court")] },
    { id: `${prefix}-caseno`, kind: "caseno", segs: [`परिवाद संख्या ________ / ${year}`] },
    {
      id: `${prefix}-p1`, kind: "party",
      segs: [v(ctx, "complainantName"), " पुत्र श्री ", v(ctx, "complainantFather"), ", निवासी ", v(ctx, "complainantAddress")],
      right: [["…… परिवादी"]],
    },
    { id: `${prefix}-vs`, kind: "versus", segs: ["बनाम"] },
    {
      id: `${prefix}-p2`, kind: "party",
      segs: [v(ctx, "accusedName"), " पुत्र श्री ", v(ctx, "accusedFather"), ", निवासी ", v(ctx, "accusedAddress")],
      right: [["…… अभियुक्त"]],
    },
  ];
}

/** A plain blank for something the case card does not hold (case number, plea date, age). */
export const GAP = BLANK;

export function signBlock(
  ctx: TemplateCtx,
  prefix: string,
  who: "complainant" | "advocate" = "complainant",
  opts: { date?: string } = {},
): Para {
  const place = val(ctx, "courtDistrict") ?? "लखनऊ";
  const right: Seg[][] =
    who === "complainant"
      ? [["परिवादी"], [v(ctx, "complainantName")], ["द्वारा"], [ctx.advocate.name], ["अधिवक्ता"]]
      : [[ctx.advocate.name], ["अधिवक्ता"], [ctx.advocate.chamber], [`पंजीकरण सं. ${ctx.advocate.enrolment}`]];
  return {
    id: `${prefix}-sign`,
    kind: "sign",
    segs: [`स्थान : ${place}\nदिनांक : ${opts.date ?? fmtDot(ctx.asOf)}`],
    right,
  };
}
