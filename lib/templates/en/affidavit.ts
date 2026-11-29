import { GAP, cite, derived, type Para, type RenderedDoc, type Seg, type TemplateCtx } from "../base";
import { advocateEn, courtBlockEn, placeEn, ve, wordsEn } from "../en-base";
import { fmtDot } from "../../law/dates";

/** Complainant's evidence on affidavit under S.145 NI Act, in English. */
export function affidavit145En(ctx: TemplateCtx): RenderedDoc {
  const { lim } = ctx;
  const p = "afd";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });

  const paras: Para[] = [
    ...courtBlockEn(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: [
        "AFFIDAVIT OF EVIDENCE OF THE COMPLAINANT UNDER ", cite("NI-145", "SECTION 145"),
        " OF THE NEGOTIABLE INSTRUMENTS ACT, 1881",
      ],
    },
    {
      id: `${p}-deponent`, kind: "salute",
      segs: [
        "I, ", ve(ctx, "complainantName"), `, aged about ${GAP} years, son of Shri `, ve(ctx, "complainantFather"),
        ", resident of ", ve(ctx, "complainantAddress"), `, occupation ${GAP}, do hereby solemnly affirm and state on oath as under:—`,
      ],
    },
    body("competent", [
      "That the deponent is the complainant in the above case and is fully conversant with its facts, and is therefore competent to swear this affidavit.",
    ]),
    body("rel", [
      "That the deponent and the accused are known to each other. The accused had borrowed a sum of ", ve(ctx, "amount"),
      " (", wordsEn(ctx), ") from the deponent towards ", ve(ctx, "debtNature"), " and had assured the deponent of its early repayment.",
    ]),
    body("cheque", [
      "That in discharge of the said legally enforceable debt, the accused issued cheque No. ", ve(ctx, "chequeNo"),
      " dated ", ve(ctx, "chequeDate"), " for ", ve(ctx, "amount"), " (", wordsEn(ctx), "), drawn on ", ve(ctx, "draweeBank"),
      ", under his signature, in favour of the deponent.",
    ]),
    body("dishonour", [
      "That the deponent presented the said cheque for payment through his bank, ", ve(ctx, "payeeBank"), ", on ",
      ve(ctx, "presentedDate"), ", and it was returned unpaid on ", ve(ctx, "memoDate"), " with the remark “",
      ve(ctx, "dishonourReason"), "”, of which the deponent received information on ", ve(ctx, "memoReceivedDate"), ".",
    ]),
    body("notice", [
      "That the deponent, through his counsel, sent a legal notice dated ", ve(ctx, "noticeSentDate"),
      " to the accused by registered post / speed post demanding payment of the cheque amount, which was served on the accused on ",
      ve(ctx, "noticeServedDate"), ".",
    ]),
    body("default", [
      "That the accused failed to pay the cheque amount within fifteen days of service of the notice, which period expired on ",
      derived(lim.paymentEnds, "noticeServedDate"), ".",
    ]),
    body("exhibits", [
      "That the original cheque No. ", ve(ctx, "chequeNo"), ", the return memo of the bank dated ", ve(ctx, "memoDate"),
      ", the copy of the legal notice dated ", ve(ctx, "noticeSentDate"),
      " and the postal receipt and tracking report are on the record of this case, and the deponent proves them. They may be marked as exhibits.",
    ]),
    body("offence", [
      "That the accused has committed an offence punishable under ", cite("NI-138", "Section 138"),
      " of the Negotiable Instruments Act, 1881, for which he is liable to be punished.",
    ]),
  ];
  const last = n;

  paras.push(
    { id: `${p}-dep-sign`, kind: "sign", segs: [""], right: [["DEPONENT"], [ve(ctx, "complainantName")]] },
    { id: `${p}-verify-h`, kind: "head", segs: ["VERIFICATION"] },
    {
      id: `${p}-verify`, kind: "verify",
      segs: [
        "I, ", ve(ctx, "complainantName"), `, the deponent above-named, do hereby verify that the contents of paragraphs 1 to ${last}`,
        " of this affidavit are true and correct to my personal knowledge. No part of it is false and nothing material has been concealed. So help me God.\n",
        `Verified at ${placeEn(ctx)} on ${fmtDot(ctx.asOf)}.`,
      ],
    },
    { id: `${p}-ver-sign`, kind: "sign", segs: [""], right: [["DEPONENT"], [ve(ctx, "complainantName")]] },
    { id: `${p}-ident-h`, kind: "head", segs: ["IDENTIFICATION"] },
    { id: `${p}-ident`, kind: "verify", segs: ["I identify the deponent, who has signed before me."] },
    {
      id: `${p}-ident-sign`, kind: "sign", segs: [""],
      right: [[advocateEn(ctx)], ["Advocate"], [`Enrolment No. ${ctx.advocate.enrolment}`]],
    },
    {
      id: `${p}-oath`, kind: "verify",
      segs: [
        `Solemnly affirmed / sworn before me on ${GAP} at ${GAP} by the deponent, who has been identified by the above-named advocate.`,
      ],
    },
    { id: `${p}-oath-sign`, kind: "sign", segs: [""], right: [["Oath Commissioner / Notary"]] },
  );

  return { kind: "affidavit", title: "Evidence affidavit", titleEn: "Evidence affidavit · S.145", paras };
}
