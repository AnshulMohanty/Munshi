import { computeLimitation, type LimitationResult } from "./law/limitation";
import type { ISODate } from "./law/dates";
import { COURT_HOLIDAYS, ADVOCATE } from "./seed";
import { renderDoc, type RenderedDoc } from "./templates";
import type { CaseFile, DocKind } from "./types";

export function limitationFor(c: CaseFile, asOf: ISODate): LimitationResult {
  const v = (k: keyof CaseFile["facts"]) => c.facts[k]?.value ?? null;
  return computeLimitation({
    chequeDate: v("chequeDate"),
    presentedDate: v("presentedDate"),
    memoDate: v("memoDate"),
    memoReceivedDate: v("memoReceivedDate"),
    noticeSentDate: v("noticeSentDate"),
    noticeServedDate: v("noticeServedDate"),
    courtDistrict: v("courtDistrict"),
    payeeDistrict: v("payeeDistrict"),
    asOf: c.filedOn ?? asOf,
    holidays: COURT_HOLIDAYS,
  });
}

export function renderFor(c: CaseFile, kind: DocKind, asOf: ISODate): RenderedDoc {
  const filing = c.filedOn ?? asOf;
  return renderDoc(kind, { c, lim: limitationFor(c, asOf), asOf: filing, advocate: ADVOCATE });
}

export const DOC_ORDER: DocKind[] = ["notice", "complaint", "condonation"];
