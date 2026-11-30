import type { DocKind, DocLang } from "../types";
import type { RenderedDoc, TemplateCtx } from "./base";
import { affidavit145 } from "./affidavit";
import { complaint138 } from "./complaint";
import { condonation } from "./condonation";
import { interim143A } from "./interim";
import { legalNotice } from "./notice";
import { vakalatnama } from "./vakalatnama";
import { affidavit145En } from "./en/affidavit";
import { complaint138En } from "./en/complaint";
import { condonationEn } from "./en/condonation";
import { interim143AEn } from "./en/interim";
import { legalNoticeEn } from "./en/notice";
import { vakalatnamaEn } from "./en/vakalatnama";

export * from "./base";
export { amountToEnglishWords, numberToEnglishWords } from "./en-words";
export { enText, toEnglishValue } from "./en-values";
export { interimCap } from "./interim";

/** The order documents arise in a Section 138 matter. */
export const DOC_ORDER: DocKind[] = ["notice", "complaint", "affidavit", "vakalatnama", "condonation", "interim"];

export const DOC_META: Record<DocKind, { hi: string; en: string; when: string }> = {
  notice: {
    hi: "विधिक नोटिस", en: "Legal notice",
    when: "Within 30 days of receiving the bank's return memo; the drawer then has 15 days to pay.",
  },
  complaint: {
    hi: "परिवाद पत्र", en: "Complaint",
    when: "After the 15-day payment window closes, within one month of the cause of action.",
  },
  affidavit: {
    hi: "साक्ष्य शपथ पत्र", en: "Evidence affidavit",
    when: "The complainant's evidence under S.145, filed with the complaint or at the evidence stage.",
  },
  vakalatnama: {
    hi: "वकालतनामा", en: "Vakalatnama",
    when: "Filed with the complaint, authorising the advocate to act for the client.",
  },
  condonation: {
    hi: "विलंब क्षमा", en: "Delay condonation",
    when: "Only when the complaint is filed after the one-month limit; goes in with the complaint.",
  },
  interim: {
    hi: "अंतरिम प्रतिकर", en: "Interim compensation",
    when: "After the accused pleads not guilty in a summary or summons trial; up to 20% of the cheque amount.",
  },
};

export const DOC_LABEL: Record<DocKind, { hi: string; en: string }> = Object.fromEntries(
  DOC_ORDER.map((k) => [k, { hi: DOC_META[k].hi, en: DOC_META[k].en }]),
) as Record<DocKind, { hi: string; en: string }>;

const HI: Record<DocKind, (ctx: TemplateCtx) => RenderedDoc> = {
  notice: legalNotice,
  complaint: complaint138,
  condonation,
  interim: interim143A,
  affidavit: affidavit145,
  vakalatnama,
};

const EN: Record<DocKind, (ctx: TemplateCtx) => RenderedDoc> = {
  notice: legalNoticeEn,
  complaint: complaint138En,
  condonation: condonationEn,
  interim: interim143AEn,
  affidavit: affidavit145En,
  vakalatnama: vakalatnamaEn,
};

/** Render a document in the given language. */
export function renderDocLang(kind: DocKind, ctx: TemplateCtx, lang: DocLang): RenderedDoc {
  return (lang === "en" ? EN : HI)[kind]({ ...ctx, lang });
}

/** Render a document in ctx.lang, else the case's own drafting language, else Hindi. */
export function renderDoc(kind: DocKind, ctx: TemplateCtx): RenderedDoc {
  return renderDocLang(kind, ctx, ctx.lang ?? ctx.c.docLang ?? "hi");
}
