/**
 * English counterparts of the shared blocks in base.ts. Values keep their field key,
 * so the paper still highlights them when the case card changes.
 */
import type { FieldKey } from "../types";
import { fmtDot } from "../law/dates";
import { formatINR } from "../law/hindi";
import { GAP, val, type Para, type Seg, type TemplateCtx } from "./base";
import { amountToEnglishWords, numberToEnglishWords } from "./en-words";
import { enText, toEnglishValue } from "./en-values";

/** A case-card value in Latin script, formatted for an English document. */
export function ve(ctx: TemplateCtx, f: FieldKey): Seg {
  const raw = val(ctx, f);
  if (!raw) return { blank: f, t: GAP };
  if (/Date$/.test(f)) return { f, t: fmtDot(raw) };
  if (f === "amount") return { f, t: `₹${formatINR(Number(raw))}/-` };
  const { c } = ctx;
  if (f === "complainantName" && c.clientName && c.clientNameHi?.trim() === raw.trim()) return { f, t: c.clientName };
  return { f, t: toEnglishValue(f, raw) };
}

/** "Rupees Three Lakh Fifty Thousand Only" */
export function wordsEn(ctx: TemplateCtx): Seg {
  const raw = val(ctx, "amount");
  const w = raw ? amountToEnglishWords(raw) : "";
  return w ? { f: "amount", t: w } : { blank: "amount", t: GAP };
}

/** "4 (four)", tied to the field the count derives from. */
export function countEn(n: number, from: FieldKey): Seg {
  return { f: from, t: `${n} (${numberToEnglishWords(n).toLowerCase()})` };
}

export function upper(s: Seg): Seg {
  if (typeof s === "string") return s.toUpperCase();
  if ("f" in s || "cite" in s || "law" in s) return { ...s, t: s.t.toUpperCase() };
  return s;
}

export function advocateEn(ctx: TemplateCtx): string {
  const name = ctx.advocate.nameEn?.trim() || enText(ctx.advocate.name);
  return name.replace(/^Adv(ocate)?\.?\s+/i, "");
}

export function chamberEn(ctx: TemplateCtx): string {
  return enText(ctx.advocate.chamber);
}

export function placeEn(ctx: TemplateCtx): string {
  return enText(val(ctx, "courtDistrict") ?? "लखनऊ");
}

export function partyEn(ctx: TemplateCtx, who: "complainant" | "accused"): Seg[] {
  return who === "complainant"
    ? [ve(ctx, "complainantName"), ", son of Shri ", ve(ctx, "complainantFather"), ", resident of ", ve(ctx, "complainantAddress")]
    : [ve(ctx, "accusedName"), ", son of Shri ", ve(ctx, "accusedFather"), ", resident of ", ve(ctx, "accusedAddress")];
}

export function courtBlockEn(ctx: TemplateCtx, prefix: string): Para[] {
  const year = ctx.asOf.slice(0, 4);
  return [
    { id: `${prefix}-court`, kind: "court", segs: ["IN THE COURT OF THE ", upper(ve(ctx, "court"))] },
    { id: `${prefix}-caseno`, kind: "caseno", segs: [`Complaint Case No. ${GAP} of ${year}`] },
    { id: `${prefix}-p1`, kind: "party", segs: partyEn(ctx, "complainant"), right: [["…… Complainant"]] },
    { id: `${prefix}-vs`, kind: "versus", segs: ["VERSUS"] },
    { id: `${prefix}-p2`, kind: "party", segs: partyEn(ctx, "accused"), right: [["…… Accused"]] },
  ];
}

export function signBlockEn(
  ctx: TemplateCtx,
  prefix: string,
  who: "complainant" | "advocate" = "complainant",
  opts: { date?: string } = {},
): Para {
  const right: Seg[][] =
    who === "complainant"
      ? [["Complainant"], [ve(ctx, "complainantName")], ["Through"], [advocateEn(ctx)], ["Advocate"]]
      : [[advocateEn(ctx)], ["Advocate"], [chamberEn(ctx)], [`Enrolment No. ${ctx.advocate.enrolment}`]];
  return {
    id: `${prefix}-sign`,
    kind: "sign",
    segs: [`Place: ${placeEn(ctx)}\nDate: ${opts.date ?? fmtDot(ctx.asOf)}`],
    right,
  };
}
